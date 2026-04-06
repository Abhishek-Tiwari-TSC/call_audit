import React, { useState, useCallback, useEffect } from "react";
import DropZone from "./components/DropZone";
import FileQueue from "./components/FileQueue";
import ResultCard from "./components/ResultCard";
import Header from "./components/Header";
import StatusBar from "./components/StatusBar";

const LEAD_SOURCES = [
  "Find Store - Store Found",
  "Arrange Call Back",
  "Website Enquiry",
  "BNPL Lead",
  "WhatsApp Lead",
  "Walk-in Follow Up",
  "Exchange Program",
  "Campaign Lead",
  "Referral",
  "Other",
];

function App() {
  const [queue, setQueue] = useState([]); // files staged with lead source
  const [results, setResults] = useState([]);
  const [processing, setProcessing] = useState(false);
  const [currentFile, setCurrentFile] = useState(null);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [error, setError] = useState(null);
  const [serverStatus, setServerStatus] = useState(null);

  // Check server health on mount
  useEffect(() => {
    fetch(`${process.env.REACT_APP_API_URL}/api/health`)
      .then((r) => r.json())
      .then((data) => setServerStatus(data))
      .catch(() => setServerStatus({ status: "offline" }));
  }, []);

  // Add files to queue with default lead source
  const handleFileDrop = useCallback((acceptedFiles) => {
    const newItems = acceptedFiles.map((file, i) => ({
      id: `${Date.now()}-${i}-${Math.random().toString(36).substr(2, 5)}`,
      file,
      leadSource: "",
    }));
    setQueue((prev) => [...prev, ...newItems]);
  }, []);

  // Update lead source for a queued file
  const updateLeadSource = useCallback((id, leadSource) => {
    setQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, leadSource } : item))
    );
  }, []);

  // Remove file from queue
  const removeFromQueue = useCallback((id) => {
    setQueue((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Apply same lead source to all untagged files
  const applyToAll = useCallback((leadSource) => {
    setQueue((prev) =>
      prev.map((item) => (item.leadSource === "" ? { ...item, leadSource } : item))
    );
  }, []);

  // Process all queued files
  const processQueue = async () => {
    if (queue.length === 0) return;

    const untagged = queue.filter((q) => !q.leadSource);
    if (untagged.length > 0) {
      setError(`${untagged.length} file(s) have no Lead Source tagged. Please tag all files before processing.`);
      return;
    }

    setError(null);
    setProcessing(true);
    setProgress({ done: 0, total: queue.length });

    const newResults = [];

    try {
      for (let i = 0; i < queue.length; i++) {
        const item = queue[i];
        setCurrentFile(item.file.name);
        setProgress({ done: i, total: queue.length });

        const formData = new FormData();
        formData.append("audio", item.file);
        formData.append("lead_source", item.leadSource);

        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/api/analyze`,
          {
            method: "POST",
            body: formData,
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Analysis failed");
        }

        newResults.push({
          id: item.id,
          ...data,
          timestamp: new Date().toLocaleString("en-IN"),
        });
      }
    } catch (err) {
      // Record the failed file
      const failedIndex = newResults.length;
      const failedItem = queue[failedIndex];

      newResults.push({
        id: failedItem?.id || `error-${Date.now()}`,
        file: {
          name: failedItem?.file?.name || "Unknown File",
          size: "—"
        },
        lead_source: failedItem?.leadSource || "",
        error: err.message,
        timestamp: new Date().toLocaleString("en-IN"),
      });
    } finally {
      // Always update results and cleanup
      setResults((prev) => [...newResults, ...prev]);
      setQueue([]);
      setProcessing(false);
      setCurrentFile(null);
      setProgress({ done: 0, total: 0 });
    }
  };

  // Export results as CSV
  const exportCSV = async () => {
    const validResults = results.filter((r) => !r.error);
    if (validResults.length === 0) {
      setError("No successful results to export.");
      return;
    }

    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/api/export-csv`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ results: validResults }),
        }
      );

      if (!response.ok) {
        throw new Error("CSV export failed");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `call-transcripts-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError("CSV export failed: " + err.message);
    }
  };

  const clearResults = () => {
    setResults([]);
    setError(null);
  };

  const successCount = results.filter((r) => !r.error).length;
  const errorCount = results.filter((r) => r.error).length;

  return (
    <div className="app">
      <Header />
      <StatusBar serverStatus={serverStatus} />

      <main className="main-content">
        {/* Step 1: Drop Files */}
        <DropZone onDrop={handleFileDrop} processing={processing} />

        {/* Step 2: Tag & Review Queue */}
        {queue.length > 0 && !processing && (
          <FileQueue
            queue={queue}
            leadSources={LEAD_SOURCES}
            onUpdateLeadSource={updateLeadSource}
            onRemove={removeFromQueue}
            onApplyToAll={applyToAll}
            onProcess={processQueue}
          />
        )}

        {/* Processing indicator */}
        {processing && (
          <div className="processing-banner">
            <div className="spinner"></div>
            <div className="processing-info">
              <p className="processing-title">
                Processing {progress.done + 1} of {progress.total}
              </p>
              <p className="processing-sub">{currentFile}</p>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${((progress.done + 1) / progress.total) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>
        )}

        {/* Error Banner */}
        {error && (
          <div className="error-banner">
            <span className="error-icon">⚠</span>
            <span>{error}</span>
            <button onClick={() => setError(null)} className="error-dismiss">✕</button>
          </div>
        )}

        {/* Results Section */}
        {results.length > 0 && (
          <div className="results-section">
            <div className="results-header">
              <div>
                <h2>Session Results</h2>
                <p className="results-summary">
                  {successCount} processed{errorCount > 0 ? ` · ${errorCount} failed` : ""}
                </p>
              </div>
              <div className="results-actions">
                <button
                  onClick={exportCSV}
                  className="export-btn"
                  disabled={successCount === 0}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  Export CSV
                </button>
                <button onClick={clearResults} className="clear-btn">Clear</button>
              </div>
            </div>
            <div className="results-grid">
              {results.map((result) => (
                <ResultCard key={result.id} result={result} />
              ))}
            </div>
          </div>
        )}
      </main>

      <footer className="footer">
        <p>Powered by ElevenLabs Scribe v1 — TSC Call Audit Pipeline</p>
      </footer>
    </div>
  );
}

export default App;