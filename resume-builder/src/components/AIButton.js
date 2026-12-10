import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import {
  ArrowPathIcon,
  ArrowUturnLeftIcon,
  DocumentTextIcon,
  Bars3BottomLeftIcon,
  BriefcaseIcon,
  ChevronDownIcon,
  PencilSquareIcon
} from "@heroicons/react/24/outline";
import AIService, { plainTextLength } from "../services/aiService";
import { useAuth } from "../contexts/AuthContext";
import { safeHtml } from "../utils/htmlUtils";
import { Button, Modal } from "./ui";
import AILoader from "./annimations/AILoader";

// "Improve with AI" under a rich-text field. The result is never written
// straight into the field: it opens in a review dialog next to the current
// text, and only "Use this" replaces it. "Restore original" brings back the
// text the resume had when it was loaded.

const ACTIONS = {
  summarize: { label: "Summarize", done: "A shorter version of your text", icon: Bars3BottomLeftIcon },
  professional: { label: "Make it professional", done: "A more professional version of your text", icon: BriefcaseIcon },
  generatePDFTemplate: { label: "Generate PDF template", done: "A template built from your details", icon: DocumentTextIcon },
  restructureTemplate: { label: "Restructure template", done: "Your template, restructured", icon: ArrowPathIcon }
};

// Readable HTML inside the review panels.
const richText =
  "text-sm leading-relaxed text-ink [&_p]:mb-2 [&_p:last-child]:mb-0 [&_ul]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 " +
  "[&_ol]:mb-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mb-1 [&_strong]:font-semibold [&_h1]:font-semibold [&_h2]:font-semibold [&_h3]:font-semibold";

const AIButton = ({
  editorInstance,
  onContentChange,
  isProMode = false,
  onAIContentChange = null,
  onAILoading = null,
  // Show the wait dialog while AI runs. Off when the page shows its own.
  showWaitDialog,
  isMobile = false,
  originalText = null,
  // Which resume field this editor holds (summary, workExperience, projects,
  // education, achievements). The server uses it to pick the right style and
  // length limit so the result fits the template.
  aiField = "general",
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  // { action, before, after } while the suggestion is being reviewed
  const [suggestion, setSuggestion] = useState(null);
  const { canUseAI } = useAuth();
  const isTokenExhausted = !canUseAI;
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!showMenu) return undefined;
    const onPointer = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setShowMenu(false); };
    const onKey = (e) => { if (e.key === "Escape") setShowMenu(false); };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [showMenu]);

  const getEditorContent = () => {
    if (!editorInstance) return "";
    try {
      // Focus first so getData() includes any pending change.
      if (editorInstance.editing && editorInstance.editing.view) {
        editorInstance.editing.view.focus();
      }
      return editorInstance.getData();
    } catch (error) {
      console.error("Error getting editor content:", error);
      return "";
    }
  };

  const applyContent = (html) => {
    if (!editorInstance) return;
    try {
      editorInstance.setData(html || "");
    } catch (error) {
      console.error("Error updating editor content:", error);
      toast.error("Could not update the text. Please try again.");
      return;
    }
    if (onContentChange) onContentChange(html);
    if (onAIContentChange) onAIContentChange(html);
  };

  const handleAIAction = async (action) => {
    setShowMenu(false);
    if (!editorInstance) {
      toast.warning("The editor is still loading. Try again in a moment.");
      return;
    }
    if (!canUseAI) {
      toast.error("You have no AI tokens left. Buy tokens to keep using AI.");
      return;
    }

    const before = getEditorContent();
    const visibleLength = plainTextLength(before);
    if (visibleLength === 0) {
      toast.warning("Add some text first.");
      return;
    }
    if (!isProMode && visibleLength < 20) {
      toast.warning("Add a little more text first (at least 20 characters).");
      return;
    }

    setIsLoading(true);
    if (onAILoading) onAILoading(true);

    try {
      let result;
      switch (action) {
        case "summarize":
          result = await AIService.summarizeContent(before, aiField);
          break;
        case "professional":
          result = await AIService.polishContent(before, aiField);
          break;
        case "generatePDFTemplate":
          result = await AIService.generatePDFTemplate(before);
          break;
        case "restructureTemplate":
          result = await AIService.restructureTemplate(before);
          break;
        default:
          throw new Error("Unknown AI action");
      }

      let after;
      if (action === "generatePDFTemplate") after = result.data.templateContent;
      else if (action === "restructureTemplate") after = result.data.restructuredContent;
      else after = result.data.rewrittenContent || result.data.summary;

      if (!after) throw new Error("The AI returned no text. Please try again.");
      setSuggestion({ action, before, after });
    } catch (error) {
      toast.error(error.message || "Could not improve the text. Please try again.");
    } finally {
      setIsLoading(false);
      if (onAILoading) onAILoading(false);
    }
  };

  const acceptSuggestion = () => {
    applyContent(suggestion.after);
    setSuggestion(null);
    toast.success("AI text added. It is saved when you save the resume.");
  };

  const restoreOriginal = () => {
    applyContent(originalText);
    toast.success("Restored your original text.");
  };

  const actions = isProMode ? ["generatePDFTemplate", "restructureTemplate"] : ["summarize", "professional"];

  return (
    <div className={`${!isProMode ? "w-full" : ""}`} data-testid="ai-button">
      <div className="flex flex-wrap items-center gap-2">
        <div ref={wrapRef} className="relative">
          <Button
            size="sm"
            icon={PencilSquareIcon}
            iconRight={isLoading || isTokenExhausted ? undefined : ChevronDownIcon}
            loading={isLoading}
            disabled={!editorInstance || isTokenExhausted}
            onClick={() => {
              const opening = !showMenu;
              setShowMenu(opening);
              // The editor's bottom bar is fixed; keep the menu clear of it.
              const el = wrapRef.current;
              if (opening && el?.scrollIntoView && window.innerHeight - el.getBoundingClientRect().bottom < 240) {
                el.scrollIntoView({ block: "center", behavior: "smooth" });
              }
            }}
            aria-haspopup="menu"
            aria-expanded={showMenu}
            title={!editorInstance ? "The editor is still loading" : isTokenExhausted ? "No AI tokens left. Buy tokens to continue." : undefined}
          >
            {isLoading ? "Working" : isTokenExhausted ? "No tokens left" : isProMode ? "AI tools" : "Improve with AI"}
          </Button>

          {showMenu && (
            <div role="menu" className="absolute left-0 top-full z-30 mt-1.5 w-56 overflow-hidden rounded-card border border-line bg-surface py-1 shadow-pop">
              {actions.map((key) => {
                const { label, icon: Icon } = ACTIONS[key];
                return (
                  <button
                    key={key}
                    type="button"
                    role="menuitem"
                    onClick={() => handleAIAction(key)}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-ink transition-colors duration-150 ease-out hover:bg-raised"
                  >
                    <Icon className="h-4 w-4 text-ink-3" aria-hidden="true" />
                    {label}
                  </button>
                );
              })}
              <p className="border-t border-line px-3 py-2 font-mono text-[11px] text-ink-3">1 token each · you review first</p>
            </div>
          )}
        </div>

        {originalText && (
          <Button size="sm" variant="ghost" icon={ArrowUturnLeftIcon} onClick={restoreOriginal} title="Bring back the text this resume had when you opened it">
            Restore original
          </Button>
        )}
      </div>

      {!isProMode && (
        <p className="mt-1.5 text-xs text-ink-3">
          {isTokenExhausted ? (
            <>
              You have no AI tokens left.{" "}
              <Link to="/payment" className="font-medium text-accent underline-offset-4 hover:underline">Buy tokens</Link>{" "}
              to keep using AI.
            </>
          ) : (
            "You see the AI's version before it replaces your text. Nothing is saved until you save the resume."
          )}
        </p>
      )}

      {/* AI request in progress */}
      <Modal open={isLoading && (showWaitDialog ?? !onAILoading)} onClose={() => {}} dismissible={false} size="sm">
        <AILoader
          title="Improving your text"
          subtitle="You'll see the suggestion before anything changes. This usually takes 10 to 30 seconds."
        />
      </Modal>

      <Modal
        open={!!suggestion}
        onClose={() => setSuggestion(null)}
        size="xl"
        title="Review the AI suggestion"
        description={suggestion ? `${ACTIONS[suggestion.action].done}. This used 1 AI token whether or not you use it.` : undefined}
        footer={(
          <>
            <Button onClick={() => setSuggestion(null)}>Keep mine</Button>
            <Button variant="brand" onClick={acceptSuggestion}>Use this</Button>
          </>
        )}
      >
        {suggestion && (
          <div className="grid gap-4 md:grid-cols-2">
            <section aria-labelledby="ai-before">
              <h3 id="ai-before" className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-3">Your text</h3>
              <div className={`max-h-[50vh] overflow-y-auto rounded-card border border-line bg-canvas p-4 text-ink-2 ${richText}`} dangerouslySetInnerHTML={safeHtml(suggestion.before)} />
            </section>
            <section aria-labelledby="ai-after">
              <h3 id="ai-after" className="mb-2 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-ink">
                <span className="h-2 w-2 rounded-full bg-highlight" aria-hidden="true" />
                Suggestion
              </h3>
              <div className={`max-h-[50vh] overflow-y-auto rounded-card border-2 border-highlight/70 bg-surface p-4 ${richText}`} dangerouslySetInnerHTML={safeHtml(suggestion.after)} />
            </section>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AIButton;
