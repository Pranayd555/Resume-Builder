import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { toast } from 'react-toastify';
import { Spinner } from './ui';
import { 
  ChevronLeftIcon, 
  ChevronRightIcon, 
  MagnifyingGlassPlusIcon, 
  MagnifyingGlassMinusIcon 
} from '@heroicons/react/24/outline';

// Set up PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';

const PDFViewer = React.memo(({ pdfUrl, onError, showLoader = true, settingsButton }) => {
  const canvasRef = useRef(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [scale, setScale] = useState(1.5);
  const [loading, setLoading] = useState(true);
  const [pdfDocument, setPdfDocument] = useState(null);
  const [isRendering, setIsRendering] = useState(false);
  const currentRenderTask = useRef(null);
  const pdfUrlRef = useRef(pdfUrl);

  // Update ref when pdfUrl changes
  useEffect(() => {
    pdfUrlRef.current = pdfUrl;
  }, [pdfUrl]);

  // Render page function - simplified and optimized
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const renderPage = useCallback(async (pdf, pageNum, renderScale) => {
    // Cancel any ongoing render task
    if (currentRenderTask.current) {
      currentRenderTask.current.cancel();
      currentRenderTask.current = null;
    }

    // Prevent multiple simultaneous renders
    if (isRendering) {
      return;
    }

    try {
      setIsRendering(true);
      const page = await pdf.getPage(pageNum);
      const canvas = canvasRef.current;
      
      if (!canvas) {
        return;
      }
      
      const context = canvas.getContext('2d');
      if (!context) {
        return;
      }

      // Calculate viewport with the provided scale
      const viewport = page.getViewport({ scale: renderScale });
      
      // Set canvas dimensions
      canvas.height = viewport.height;
      canvas.width = viewport.width;

      // Render the page
      const renderContext = {
        canvasContext: context,
        viewport: viewport,
      };

      currentRenderTask.current = page.render(renderContext);
      await currentRenderTask.current.promise;
    } catch (error) {
      if (error.name !== 'RenderingCancelled') {
        console.error('Error rendering page:', error);
        toast.error('Failed to render PDF page');
      }
    } finally {
      setIsRendering(false);
      currentRenderTask.current = null;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load PDF document
  useEffect(() => {
    if (!pdfUrl) return;

    let loadingTask = null;
    let isMounted = true;

    const loadPDF = async () => {
      try {
        setLoading(true);
        
        // Load the PDF document
        loadingTask = pdfjsLib.getDocument(pdfUrl);
        const pdf = await loadingTask.promise;
        
        if (isMounted) {
          setPdfDocument(pdf);
          setTotalPages(pdf.numPages);
          setCurrentPage(1);
          setScale(1.5);
        }
        
      } catch (error) {
        if (isMounted) {
          console.error('Error loading PDF:', error);
          toast.error('Failed to load PDF preview');
          if (onError) onError(error);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadPDF();

    // Cleanup function
    return () => {
      isMounted = false;
      if (loadingTask) {
        loadingTask.destroy();
      }
    };
  }, [pdfUrl, onError]);

  // Render page when document, page, or scale changes
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (pdfDocument && canvasRef.current && !isRendering) {
      renderPage(pdfDocument, currentPage, scale);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdfDocument, currentPage, scale, renderPage]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (pdfDocument) {
        pdfDocument.destroy();
      }
      if (currentRenderTask.current) {
        currentRenderTask.current.cancel();
      }
    };
  }, [pdfDocument]);

  // Navigation functions
  const changePage = useCallback((newPage) => {
    if (newPage < 1 || newPage > totalPages) return;
    setCurrentPage(newPage);
  }, [totalPages]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const changeScale = useCallback((newScale) => {
    if (newScale < 0.5 || newScale > 3.0) return;
    setScale(newScale);
  }, []);

  const nextPage = useCallback(() => changePage(currentPage + 1), [changePage, currentPage]);
  const prevPage = useCallback(() => changePage(currentPage - 1), [changePage, currentPage]);
  const zoomIn = useCallback(() => changeScale(scale + 0.25), [changeScale, scale]);
  const zoomOut = useCallback(() => changeScale(scale - 0.25), [changeScale, scale]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (event) => {
      switch (event.key) {
        case 'ArrowLeft':
          event.preventDefault();
          prevPage();
          break;
        case 'ArrowRight':
          event.preventDefault();
          nextPage();
          break;
        case '+':
        case '=':
          event.preventDefault();
          zoomIn();
          break;
        case '-':
          event.preventDefault();
          zoomOut();
          break;
        default:
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [prevPage, nextPage, zoomIn, zoomOut]);

  if (loading && showLoader) {
    return (
      <div className="flex h-full min-h-[50vh] flex-col items-center justify-center gap-3 p-8 text-center" role="status">
        <Spinner size="lg" className="text-ink-3" />
        <p className="text-sm text-ink-2">Loading the PDF</p>
      </div>
    );
  }

  if (loading && !showLoader) {
    return null;
  }

  const iconButton =
    'inline-flex h-10 w-10 items-center justify-center rounded-control border border-line-strong bg-surface text-ink-2 shadow-card ' +
    'transition-colors duration-150 ease-out hover:bg-raised hover:text-ink disabled:cursor-not-allowed disabled:opacity-50';
  const pageLabel = (
    <span className="px-1 text-sm tabular-nums text-ink-2" aria-live="polite">
      Page <span className="font-mono text-ink">{currentPage}</span> of <span className="font-mono text-ink">{totalPages}</span>
    </span>
  );

  return (
    <div className="flex flex-col h-full">
      {/* PDF controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-3 py-2 sm:px-4">
        {/* Mobile: page navigation with the settings button */}
        <div className="flex w-full items-center justify-center gap-2 md:hidden">
          <button
            type="button"
            onClick={prevPage}
            disabled={currentPage <= 1}
            className={iconButton}
            title="Previous page (←)"
            aria-label="Previous page"
          >
            <ChevronLeftIcon className="h-4 w-4" aria-hidden="true" />
          </button>

          {pageLabel}

          <button
            type="button"
            onClick={nextPage}
            disabled={currentPage >= totalPages}
            className={iconButton}
            title="Next page (→)"
            aria-label="Next page"
          >
            <ChevronRightIcon className="h-4 w-4" aria-hidden="true" />
          </button>

          {/* Settings button on mobile - replaces zoom controls */}
          {settingsButton && (
            <div className="ml-2">
              {settingsButton}
            </div>
          )}
        </div>

        {/* Desktop: page navigation */}
        <div className="hidden items-center gap-2 md:flex">
          <button
            type="button"
            onClick={prevPage}
            disabled={currentPage <= 1}
            className={iconButton}
            title="Previous page (←)"
            aria-label="Previous page"
          >
            <ChevronLeftIcon className="h-4 w-4" aria-hidden="true" />
          </button>

          {pageLabel}

          <button
            type="button"
            onClick={nextPage}
            disabled={currentPage >= totalPages}
            className={iconButton}
            title="Next page (→)"
            aria-label="Next page"
          >
            <ChevronRightIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Desktop: settings button between pagination and zoom controls */}
        {settingsButton && (
          <div className="hidden items-center md:flex">
            {settingsButton}
          </div>
        )}

        <div className="hidden items-center gap-2 md:flex">
          <button
            type="button"
            onClick={zoomOut}
            disabled={scale <= 0.5}
            className={iconButton}
            title="Zoom out (-)"
            aria-label="Zoom out"
          >
            <MagnifyingGlassMinusIcon className="h-4 w-4" aria-hidden="true" />
          </button>

          <span className="min-w-[3.5rem] text-center font-mono text-xs tabular-nums text-ink-2">
            {Math.round(scale * 100)}%
          </span>

          <button
            type="button"
            onClick={zoomIn}
            disabled={scale >= 3.0}
            className={iconButton}
            title="Zoom in (+)"
            aria-label="Zoom in"
          >
            <MagnifyingGlassPlusIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* PDF canvas container: a raised well; scrolls only when zoomed in */}
      <div className="flex-1 overflow-auto bg-raised p-3 sm:p-6">
        <div className="flex justify-center items-center min-h-full">
          {/* The resume sheet stays white in both themes: it is the document itself. */}
          <div className="overflow-hidden border border-line bg-white shadow-card">
            <canvas
              ref={canvasRef}
              className="block bg-white"
              style={{
                maxWidth: '100%',
                height: 'auto',
                display: 'block',
                backgroundColor: 'white'
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
});

export default PDFViewer;
