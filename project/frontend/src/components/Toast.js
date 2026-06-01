import React from 'react';

export default function Toast({ message }) {
  if (!message) return null;
  return (
    <div className="toast">
      <div className="toast-dot" />
      {message}
    </div>
  );
}
