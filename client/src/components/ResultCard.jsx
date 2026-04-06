import React, { useState } from "react";

function ConfidenceRing({ value }) {
  const radius = 32;
  const stroke = 5;
  const normalizedRadius = radius - stroke / 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (value / 100) * circumference;

  const getColor = (val) => {
    if (val >= 80) return "#22c55e";
    if (val >= 60) return "#eab308";
    if (val >= 40) return "#f97316";
    return "#ef4444";
  };

  return (
    <div className="confidence-ring">
      <svg height={radius * 2} width={radius * 2}>
        <circle stroke="#2a2d3a" fill="transparent" strokeWidth={stroke} r={normalizedRadius} cx={radius} cy={radius} />
        <circle
          stroke={getColor(value)}
          fill="transparent"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          style={{ strokeDashoffset, transition: "stroke-dashoffset 1s ease-in-out" }}
          r={normalizedRadius}
          cx={radius}
          cy={radius}
          transform={`rotate(-90 ${radius} ${radius})`}
        />
      </svg>
      <div className="confidence-value">
        <span className="confidence-number">{value}%</span>
      </div>
    </div>
  );
}

function ResultCard({ result }) {
  const [expanded, setExpanded] = useState(false);

  // Error result
  if (result.error) {
    return (
      <div className="result-card result-error">
        <div className="result-card-header">
          <div className="file-info">
            <div className="file-icon error-icon-bg">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="15" y1="9" x2="9" y2="15" />
                <line x1="9" y1="9" x2="15" y2="15" />
              </svg>
            </div>
            <div>
              <p className="file-name">{result.file.name}</p>
              <p className="file-meta error-text">{result.error}</p>
            </div>
          </div>
          <span className="lead-badge">{result.lead_source}</span>
        </div>
      </div>
    );
  }

  const { file, lead_source, transcription, language, timestamp } = result;

  return (
    <div className="result-card">
      <div className="result-card-header">
        <div className="file-info">
          <div className="file-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 18V5l12-2v13" />
              <circle cx="6" cy="18" r="3" />
              <circle cx="18" cy="16" r="3" />
            </svg>
          </div>
          <div>
            <p className="file-name">{file.name}</p>
            <p className="file-meta">{file.size} · {timestamp}</p>
          </div>
        </div>
        <div className="card-right">
          <span className="lead-badge">{lead_source}</span>
          <ConfidenceRing value={language.confidence || 0} />
        </div>
      </div>

      <div className="result-sections">
        {/* Language + Stats row */}
        <div className="result-stats">
          <div className="stat">
            <span className="stat-value accent">{language.detected}</span>
            <span className="stat-label">Language</span>
          </div>
          <div className="stat">
            <span className="stat-value">{language.code}</span>
            <span className="stat-label">Code</span>
          </div>
          <div className="stat">
            <span className="stat-value">{transcription.word_count}</span>
            <span className="stat-label">Words</span>
          </div>
          <div className="stat">
            <span className="stat-value">{language.confidence}%</span>
            <span className="stat-label">Confidence</span>
          </div>
        </div>

        {/* Transcript */}
        <div className="result-section">
          <h3 className="section-title">Transcript</h3>
          <div className={`transcription-text ${expanded ? "expanded" : ""}`}>
            {transcription.text || "No speech detected in this recording."}
          </div>
          {transcription.text && transcription.text.length > 300 && (
            <button className="expand-btn" onClick={() => setExpanded(!expanded)}>
              {expanded ? "Show less" : "Show full transcript"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default ResultCard;
