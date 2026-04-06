import React, { useState } from "react";

function FileQueue({ queue, leadSources, onUpdateLeadSource, onRemove, onApplyToAll, onProcess }) {
  const [bulkSource, setBulkSource] = useState("");

  const allTagged = queue.every((item) => item.leadSource !== "");
  const untaggedCount = queue.filter((item) => item.leadSource === "").length;

  const handleBulkApply = () => {
    if (bulkSource) {
      onApplyToAll(bulkSource);
      setBulkSource("");
    }
  };

  const formatSize = (bytes) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="queue-section">
      <div className="queue-header">
        <div>
          <h2>Tag Lead Source ({queue.length} files)</h2>
          <p className="queue-sub">
            {allTagged
              ? "All files tagged — ready to process"
              : `${untaggedCount} file(s) need a Lead Source`}
          </p>
        </div>
      </div>

      {/* Bulk apply */}
      <div className="bulk-apply">
        <span className="bulk-label">Apply to all untagged:</span>
        <select
          value={bulkSource}
          onChange={(e) => setBulkSource(e.target.value)}
          className="lead-select bulk-select"
        >
          <option value="">Select Lead Source</option>
          {leadSources.map((src) => (
            <option key={src} value={src}>{src}</option>
          ))}
        </select>
        <button
          onClick={handleBulkApply}
          disabled={!bulkSource}
          className="bulk-btn"
        >
          Apply
        </button>
      </div>

      {/* File list */}
      <div className="queue-list">
        {queue.map((item) => (
          <div key={item.id} className={`queue-item ${item.leadSource ? "tagged" : "untagged"}`}>
            <div className="queue-file-info">
              <div className="queue-file-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 18V5l12-2v13" />
                  <circle cx="6" cy="18" r="3" />
                  <circle cx="18" cy="16" r="3" />
                </svg>
              </div>
              <div>
                <p className="queue-file-name">{item.file.name}</p>
                <p className="queue-file-size">{formatSize(item.file.size)}</p>
              </div>
            </div>

            <div className="queue-controls">
              <select
                value={item.leadSource}
                onChange={(e) => onUpdateLeadSource(item.id, e.target.value)}
                className={`lead-select ${item.leadSource ? "selected" : ""}`}
              >
                <option value="">Select Lead Source</option>
                {leadSources.map((src) => (
                  <option key={src} value={src}>{src}</option>
                ))}
              </select>
              <button onClick={() => onRemove(item.id)} className="remove-btn" title="Remove">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Process button */}
      <div className="queue-footer">
        <button
          onClick={onProcess}
          className={`process-btn ${allTagged ? "ready" : "disabled"}`}
          disabled={!allTagged}
        >
          {allTagged
            ? `Process ${queue.length} Recording${queue.length > 1 ? "s" : ""}`
            : `Tag all files to continue`}
        </button>
      </div>
    </div>
  );
}

export default FileQueue;
