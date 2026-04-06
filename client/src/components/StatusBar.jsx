import React from "react";

function StatusBar({ serverStatus }) {
  if (!serverStatus) {
    return (
      <div className="status-bar status-loading">
        <span className="status-dot pulse"></span>
        Connecting to server...
      </div>
    );
  }

  if (serverStatus.status === "offline") {
    return (
      <div className="status-bar status-error">
        <span className="status-dot"></span>
        Server offline — run <code>npm start</code> in <code>/server</code>
      </div>
    );
  }

  const regionLabel = serverStatus.api_base_url?.includes("in.residency")
    ? "India"
    : serverStatus.api_base_url?.includes("eu.residency")
    ? "EU"
    : "Global";

  return (
    <div className={`status-bar ${serverStatus.elevenlabs_configured ? "status-ok" : "status-warn"}`}>
      <span className="status-dot"></span>
      {serverStatus.elevenlabs_configured
        ? `Server connected · ElevenLabs API configured · Region: ${regionLabel}`
        : "Server connected · ElevenLabs API key missing — add it to server/.env"}
    </div>
  );
}

export default StatusBar;
