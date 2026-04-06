import React, { useCallback } from "react";
import { useDropzone } from "react-dropzone";

function DropZone({ onDrop, processing }) {
  const onDropAccepted = useCallback(
    (files) => onDrop(files),
    [onDrop]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDropAccepted,
    accept: {
      "audio/mpeg": [".mp3"],
      "audio/wav": [".wav"],
      "audio/x-m4a": [".m4a"],
      "audio/ogg": [".ogg"],
      "audio/webm": [".webm"],
      "audio/flac": [".flac"],
      "video/mp4": [".mp4"],
    },
    multiple: true,
    disabled: processing,
  });

  return (
    <div
      {...getRootProps()}
      className={`dropzone ${isDragActive ? "dropzone-active" : ""} ${processing ? "dropzone-processing" : ""}`}
    >
      <input {...getInputProps()} />
      {isDragActive ? (
        <div className="dropzone-content">
          <div className="drop-icon bounce">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
          </div>
          <p className="dropzone-title">Drop recordings here</p>
        </div>
      ) : (
        <div className="dropzone-content">
          <div className="upload-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </div>
          <p className="dropzone-title">Drag & drop call recordings</p>
          <p className="dropzone-sub">
            or click to browse · MP3, WAV, M4A, OGG, FLAC · Up to 100 MB per file
          </p>
        </div>
      )}
    </div>
  );
}

export default DropZone;
