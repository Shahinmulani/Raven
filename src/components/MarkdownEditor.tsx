'use client';

import { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { diffWords } from 'diff';

export default function MarkdownEditor() {
  const [content, setContent] = useState('');
  const [selectedText, setSelectedText] = useState('');
  const [editRequest, setEditRequest] = useState('');
  const [editedText, setEditedText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showDiff, setShowDiff] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Load initial content from manual.mmd
    fetch('/manual.mmd')
      .then((res) => res.text())
      .then((text) => {
        setContent(text);
        setHistory([text]);
        setHistoryIndex(0);
      })
      .catch((err) => console.error('Failed to load content:', err));
  }, []);

  const handleTextSelection = () => {
    const selection = window.getSelection();
    if (selection && selection.toString().trim()) {
      setSelectedText(selection.toString().trim());
    }
  };

  const handleEdit = async () => {
    if (!selectedText || !editRequest.trim()) {
      alert('Please select text and enter an edit request');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/edit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          selectedText,
          editRequest,
          fullContent: content,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to edit text');
      }

      const data = await response.json();
      setEditedText(data.editedText);
      setShowDiff(true);
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const applyEdit = () => {
    if (!selectedText || !editedText) return;

    const newContent = content.replace(selectedText, editedText);
    setContent(newContent);
    
    // Update history
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newContent);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);

    // Reset state
    setSelectedText('');
    setEditRequest('');
    setEditedText('');
    setShowDiff(false);
  };

  const discardEdit = () => {
    setSelectedText('');
    setEditRequest('');
    setEditedText('');
    setShowDiff(false);
  };

  const undo = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      setContent(history[newIndex]);
    }
  };

  const redo = () => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      setContent(history[newIndex]);
    }
  };

  const renderDiff = () => {
    if (!selectedText || !editedText) return null;

    const diff = diffWords(selectedText, editedText);
    return (
      <div className="mt-4 p-4 bg-gray-50 rounded-lg border">
        <h3 className="font-semibold mb-2">Preview Changes:</h3>
        <div className="space-y-1">
          {diff.map((part, index) => {
            const color = part.added
              ? 'bg-green-200 text-green-900'
              : part.removed
              ? 'bg-red-200 text-red-900'
              : 'bg-transparent';
            return (
              <span key={index} className={color}>
                {part.value}
              </span>
            );
          })}
        </div>
        <div className="mt-4 flex gap-2">
          <button
            onClick={applyEdit}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
          >
            Accept
          </button>
          <button
            onClick={discardEdit}
            className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
          >
            Discard
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Main Editor Area */}
      <div className="flex-1 flex flex-col">
        {/* Toolbar */}
        <div className="bg-white border-b px-4 py-2 flex items-center gap-2">
          <button
            onClick={undo}
            disabled={historyIndex <= 0}
            className="px-3 py-1 bg-gray-200 rounded hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Undo
          </button>
          <button
            onClick={redo}
            disabled={historyIndex >= history.length - 1}
            className="px-3 py-1 bg-gray-200 rounded hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Redo
          </button>
        </div>

        {/* Content Area */}
        <div
          ref={contentRef}
          onMouseUp={handleTextSelection}
          className="flex-1 overflow-auto p-8 bg-white"
        >
          <div className="prose prose-lg max-w-none">
            <ReactMarkdown>{content}</ReactMarkdown>
          </div>
        </div>
      </div>

      {/* Sidebar */}
      <div className="w-96 bg-white border-l flex flex-col">
        <div className="p-4 border-b">
          <h2 className="text-xl font-semibold">AI Editor</h2>
          {selectedText && (
            <div className="mt-2 p-2 bg-blue-50 rounded text-sm">
              <strong>Selected:</strong> "{selectedText.substring(0, 50)}
              {selectedText.length > 50 ? '...' : ''}"
            </div>
          )}
        </div>

        <div className="flex-1 p-4 flex flex-col">
          <textarea
            value={editRequest}
            onChange={(e) => setEditRequest(e.target.value)}
            placeholder="Enter your edit request (e.g., 'make this more concise', 'add bullet points', 'fix grammar')"
            className="flex-1 p-3 border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <button
            onClick={handleEdit}
            disabled={!selectedText || !editRequest.trim() || isLoading}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Processing...' : 'Edit with AI'}
          </button>

          {showDiff && renderDiff()}
        </div>
      </div>
    </div>
  );
}

