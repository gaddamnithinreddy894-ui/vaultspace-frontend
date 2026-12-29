import React, { useState, useEffect, useRef } from "react";
import "./FolderMenu.css";

export default function FolderMenu({
  folder,
  active,
  selected,
  onOpen,
  onRename,
  onDelete,
  onSelect
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function closeMenu(e) {
      if (ref.current && !ref.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }

    document.addEventListener("pointerdown", closeMenu);

    return () => {
      document.removeEventListener("pointerdown", closeMenu);
    };
  }, []);

  return (
    <div className="folder-menu-wrap" ref={ref}>
      <div className={`folder-chip ${active ? "current" : ""} ${selected ? "chosen" : ""}`}>
        <button className="folder-open" onClick={() => onOpen(folder.id)}>
          📁 {folder.name}
        </button>

        <button
          className="folder-dots"
          aria-label="Folder options"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          ⋮
        </button>
      </div>

      {menuOpen && (
        <div className="folder-dropdown">
          <button onClick={() => {
            setMenuOpen(false);
            onRename(folder);
          }}>
            ✏️ Rename
          </button>

          <button onClick={() => {
            setMenuOpen(false);
            onSelect(folder.id);
          }}>
            ☑️ {selected ? "Deselect" : "Select"}
          </button>

          <button className="folder-delete" onClick={() => {
            setMenuOpen(false);
            onDelete(folder);
          }}>
            🗑️ Delete
          </button>
        </div>
      )}
    </div>
  );
}