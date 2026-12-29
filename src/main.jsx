import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";

import EmailLogin from "./components/EmailLogin.jsx";
import CinematicEntry from "./components/CinematicEntry";

import "./style.css";
import "./components/Dashboard.css";
import "./components/GalleryDashboard.css";
import "./components/GalleryLogin.css";

const API = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, "");
if (!API) {
  throw new Error("VITE_API_URL is missing");
}
// ================= API REQUEST =================

async function request(
  path,
  { token, method = "GET", body, blob = false } = {}
) {
  const headers = {};

  if (token) {
    headers.Authorization = "Bearer " + token;
  }

  if (body && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(API + path, {
    method,
    headers,
    body:
      body instanceof FormData
        ? body
        : body
        ? JSON.stringify(body)
        : undefined
  });

  if (!response.ok) {
    let data = {};

    try {
      data = await response.json();
    } catch {}

    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : "Request failed (" + response.status + ")"
    );
  }

  if (blob) return response.blob();

  if (response.status === 204) return null;

  return response.json();
}

// ================= FOLDER MENU =================

function FolderMenu({
  folder,
  active,
  selected,
  onOpen,
  onRename,
  onDelete,
  onSelect
}) {
  const [menu, setMenu] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function closeMenu(e) {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target)
      ) {
        setMenu(false);
      }
    }

    document.addEventListener("pointerdown", closeMenu);

    return () => {
      document.removeEventListener(
        "pointerdown",
        closeMenu
      );
    };
  }, []);

  return (
    <div ref={menuRef} className="folder-item">
      <button
        className={
          "folder-open " +
          (active ? "folder-active " : "") +
          (selected ? "folder-selected" : "")
        }
        onClick={() => onOpen(folder.id)}
      >
        📁 {folder.name}
      </button>

      <button
        className="folder-dots"
        onClick={() => setMenu(!menu)}
        aria-label="Folder options"
      >
        ⋮
      </button>

      {menu && (
        <div className="folder-dropdown">
          <button
            onClick={() => {
              setMenu(false);
              onRename(folder);
            }}
          >
            ✏️ Rename
          </button>

          <button
            onClick={() => {
              setMenu(false);
              onSelect(folder.id);
            }}
          >
            {selected ? "☑ Deselect" : "☐ Select"}
          </button>

          <button
            className="delete-option"
            onClick={() => {
              setMenu(false);
              onDelete(folder);
            }}
          >
            🗑 Delete
          </button>
        </div>
      )}
    </div>
  );
}

// ================= MAIN APPLICATION =================

function App() {
  const [session, setSession] = useState(null);
  const [files, setFiles] = useState([]);
  const [folders, setFolders] = useState([]);

  const [view, setView] = useState("All files");
  const [folder, setFolder] = useState("");

  const [selectedFolders, setSelectedFolders] =
    useState([]);

  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null);
  const [usage, setUsage] = useState(0);

  // NEW: Multiple upload progress

  const [uploadProgress, setUploadProgress] =
    useState(null);

  const upload = useRef(null);

  const api = (path, options = {}) =>
    request(path, {
      token: session?.token,
      ...options
    });

  // ================= LOAD GALLERY =================

  async function refresh(s = session) {
    if (!s) return;

    const [a, b, c, d] = await Promise.all([
      request("/files", {
        token: s.token
      }),

      request("/files?trash=true", {
        token: s.token
      }),

      request("/folders", {
        token: s.token
      }),

      request("/storage/usage", {
        token: s.token
      })
    ]);

    setFiles([...a, ...b]);
    setFolders(c);
    setUsage(d.total_bytes);
  }

  // ================= EMAIL LOGIN SUCCESS =================

  async function handleSession(s) {
    setSession(s);
    setView("All files");
    setFolder("");
    setSelectedFolders([]);
    setError("");

    try {
      await refresh(s);
    } catch (e) {
      setError(e.message);
    }
  }

  // ================= COMMON ACTION =================

  async function action(fn) {
    setError("");

    try {
      await fn();
      await refresh();
    } catch (e) {
      setError(e.message);
    }
  }

  // ================= LOCK GALLERY =================

  async function lock() {
    try {
      await api("/gallery/lock", {
        method: "POST"
      });
    } catch {}

    setSession(null);
    setFiles([]);
    setFolders([]);
    setFolder("");
    setSelectedFolders([]);
    setPreview(null);
    setError("");
    setView("All files");
    setUsage(0);
    setName("");
    setBusy(false);
    setUploadProgress(null);

    localStorage.removeItem("vaultspace_id");
  }

  // ================= CREATE FOLDER =================

  async function addFolder(e) {
    e.preventDefault();

    if (!name.trim()) return;

    await action(async () => {
      await api("/folders", {
        method: "POST",
        body: {
          name: name.trim()
        }
      });

      setName("");
    });
  }

  // ================= RENAME FOLDER =================

  async function renameFolder(f) {
    const newName = prompt(
      "Enter new folder name:",
      f.name
    );

    if (
      !newName?.trim() ||
      newName.trim() === f.name
    ) {
      return;
    }

    await action(async () => {
      await api("/folders/" + f.id, {
        method: "PATCH",
        body: {
          name: newName.trim()
        }
      });
    });
  }

  // ================= DELETE FOLDER =================

  async function deleteFolder(f) {
    const confirmed = confirm(
      "Delete this folder? Its photos and videos will remain in All files."
    );

    if (!confirmed) return;

    await action(async () => {
      await api("/folders/" + f.id, {
        method: "DELETE"
      });

      setFolder(current =>
        current === f.id ? "" : current
      );

      setSelectedFolders(prev =>
        prev.filter(item => item !== f.id)
      );
    });
  }

  // ================= SELECT FOLDER =================

  function selectFolder(id) {
    setSelectedFolders(prev =>
      prev.includes(id)
        ? prev.filter(item => item !== id)
        : [...prev, id]
    );
  }

  // ================= MULTIPLE MEDIA UPLOAD =================

  async function uploadFiles(e) {
    const list = Array.from(e.target.files || []);

    if (!list.length || busy) return;

    setBusy(true);
    setError("");

    const total = list.length;
    const batchSize = 5;

    let completed = 0;
    let failed = 0;

    setUploadProgress({
      completed: 0,
      total,
      failed: 0
    });

    const folderQuery =
      view === "Folders" && folder
        ? "?folder_id=" + encodeURIComponent(folder)
        : "";

    try {
      for (let i = 0; i < total; i += batchSize) {
        const batch = list.slice(i, i + batchSize);

        await Promise.all(
          batch.map(async (f) => {
            try {
              const body = new FormData();

              body.append("file", f);

              await api("/files/upload" + folderQuery, {
                method: "POST",
                body
              });
            } catch (err) {
              failed++;
              console.error("Upload failed:", f.name, err);
            } finally {
              completed++;

              setUploadProgress({
                completed,
                total,
                failed
              });
            }
          })
        );
      }

      await refresh();

      if (failed > 0) {
        setError(
          `${total - failed} uploaded successfully. ` +
          `${failed} files failed. Please retry failed files.`
        );
      }

    } catch (e) {
      setError(e.message);

    } finally {
      setBusy(false);

      if (upload.current) {
        upload.current.value = "";
      }
    }
  }

  // ================= DOWNLOAD =================

  async function download(f) {
    try {
      const blob = await api(
        "/files/" + f.id + "/content?download=true",
        { blob: true }
      );

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");

      a.href = url;
      a.download = f.name;
      a.click();

      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);

    } catch (e) {
      setError(e.message);
    }
  }

  // ================= FILTER FILES =================

  const visible = files.filter(f => {
    if (view === "Trash") {
      return f.deleted_at != null;
    }

    if (f.deleted_at != null) {
      return false;
    }

    if (view === "Favorites") {
      return !!f.favorite;
    }

    if (view === "Folders") {
      return !!folder && f.folder_id === folder;
    }

    return true;
  });

  // ================= EMAIL LOGIN PAGE =================

  if (!session) {
    return (
      <EmailLogin
        request={request}
        onSession={handleSession}
      />
    );
  }

  // ================= DASHBOARD =================

  return (
    <div className="layout">
      <aside>
        <h2>◈ VaultSpace</h2>

        <p
          style={{
            overflowWrap: "anywhere",
            fontSize: 11
          }}
        >
          Gallery ID: {session.gallery_id}
        </p>

        {["All files", "Folders", "Favorites", "Trash"]
          .map(v => (
            <button
              key={v}
              className={
                view === v ? "nav active" : "nav"
              }
              disabled={busy}
              onClick={() => {
                setView(v);
                setError("");
              }}
            >
              {v}
            </button>
          ))}

        <div className="usage">
          Storage used
          <br />

          <strong>
            {(usage / 1048576).toFixed(2)} MB
          </strong>
        </div>

        <button
          className="nav"
          disabled={busy}
          onClick={lock}
        >
          🔒 Lock gallery
        </button>
      </aside>

      <main className="content">
        <header>
          <div>
            <h1>{view}</h1>
            <p>{visible.length} files</p>
          </div>

          {view !== "Trash" &&
            (view !== "Folders" || folder) && (
              <button
                className="primary"
                disabled={busy}
                onClick={() => upload.current?.click()}
              >
                {busy
                  ? "Uploading..."
                  : "Upload media"}
              </button>
            )}

          <input
            ref={upload}
            type="file"
            accept="image/*,video/*"
            multiple
            hidden
            onChange={uploadFiles}
          />
        </header>

        {/* ================= UPLOAD PROGRESS ================= */}

        {uploadProgress && (
          <div
            style={{
              marginTop: "20px",
              padding: "18px",
              borderRadius: "14px",
              background: "#191027",
              border: "1px solid #9955ee",
              color: "#ffffff"
            }}
          >
            <strong>
              {busy ? "Uploading media..." : "Upload finished"}
            </strong>

            <p>
              {uploadProgress.completed} /{" "}
              {uploadProgress.total} processed
            </p>

            <div
              style={{
                width: "100%",
                height: "12px",
                background: "#342442",
                borderRadius: "10px",
                overflow: "hidden"
              }}
            >
              <div
                style={{
                  width:
                    (uploadProgress.completed /
                      uploadProgress.total) * 100 + "%",
                  height: "100%",
                  background:
                    "linear-gradient(90deg, #793aff, #d78cff)",
                  transition: "width 0.3s"
                }}
              />
            </div>

            <p>
              {Math.round(
                (uploadProgress.completed /
                  uploadProgress.total) * 100
              )}%
            </p>

            {uploadProgress.failed > 0 && (
              <p style={{ color: "#ff9999" }}>
                Failed: {uploadProgress.failed}
              </p>
            )}

            {!busy && (
              <button
                onClick={() => setUploadProgress(null)}
              >
                Dismiss
              </button>
            )}
          </div>
        )}

        {error && (
          <p className="error">{error}</p>
        )}

        {/* ================= FOLDER SECTION ================= */}

        {view === "Folders" && (
          <>
            <form
              className="row"
              onSubmit={addFolder}
            >
              <input
                placeholder="New folder name"
                value={name}
                onChange={e => setName(e.target.value)}
              />

              <button className="primary">
                Create folder
              </button>
            </form>

            <div className="folder-list">
              {folders.map(f => (
                <FolderMenu
                  key={f.id}
                  folder={f}
                  active={folder === f.id}
                  selected={selectedFolders.includes(f.id)}
                  onOpen={setFolder}
                  onRename={renameFolder}
                  onDelete={deleteFolder}
                  onSelect={selectFolder}
                />
              ))}
            </div>

            {selectedFolders.length > 0 && (
              <p>
                {selectedFolders.length} folder(s) selected
              </p>
            )}

            {folder && (
              <h3>
                📁 {
                  folders.find(f => f.id === folder)?.name
                }
              </h3>
            )}
          </>
        )}

        {/* ================= EMPTY GALLERY ================= */}

        {!visible.length ? (
          <div className="empty">
            <svg
              className="vault-art"
              viewBox="0 0 360 240"
            >
              <defs>
                <linearGradient
                  id="folderGold"
                  x1="0"
                  y1="0"
                  x2="1"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor="#ffd591"
                  />

                  <stop
                    offset="100%"
                    stopColor="#a564d9"
                  />
                </linearGradient>
              </defs>

              <ellipse
                cx="180"
                cy="200"
                rx="135"
                ry="20"
                fill="none"
                stroke="#b657ff"
                strokeWidth="3"
              />

              <path
                d="M80 90 L80 65
                   Q80 55 95 55
                   L145 55 L165 75
                   L265 75 Q280 75 280 90
                   L280 175 Q280 190 265 190
                   L95 190 Q80 190 80 175 Z"
                fill="#25172f"
                stroke="url(#folderGold)"
                strokeWidth="5"
              />

              <path
                d="M180 110 L205 135
                   L180 160 L155 135 Z"
                fill="none"
                stroke="#ffd591"
                strokeWidth="4"
              />
            </svg>

            <h2>
              {view === "Folders" && !folder
                ? "Select a folder"
                : "No files here yet."}
            </h2>

            <p>
              Upload your photos and videos to get started.
            </p>
          </div>
        ) : (
          <div className="grid">
            {visible.map(f => (
              <article key={f.id}>
                <Media
                  f={f}
                  token={session.token}
                  onPreview={() => setPreview(f)}
                />

                <div className="details">
                  <strong>{f.name}</strong>

                  <small>
                    {(f.size / 1048576).toFixed(2)} MB
                  </small>

                  <div className="actions">
                    {view === "Trash" ? (
                      <>
                        <button
                          onClick={() =>
                            action(() =>
                              api(
                                "/files/" + f.id + "/restore",
                                { method: "POST" }
                              )
                            )
                          }
                        >
                          Restore
                        </button>

                        <button
                          onClick={() => {
                            if (confirm("Permanently delete?")) {
                              action(() =>
                                api(
                                  "/files/" + f.id + "/permanent",
                                  { method: "DELETE" }
                                )
                              );
                            }
                          }}
                        >
                          Delete
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() =>
                            action(() =>
                              api(
                                "/files/" + f.id + "/favorite",
                                {
                                  method: "PATCH",
                                  body: {
                                    favorite: !f.favorite
                                  }
                                }
                              )
                            )
                          }
                        >
                          {f.favorite
                            ? "★ Saved"
                            : "☆ Favorite"}
                        </button>

                        <button
                          onClick={() => download(f)}
                        >
                          Download
                        </button>

                        <button
                          onClick={() => {
                            if (confirm("Move file to Trash?")) {
                              action(() =>
                                api(
                                  "/files/" + f.id,
                                  { method: "DELETE" }
                                )
                              );
                            }
                          }}
                        >
                          Trash
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      {/* ================= FULL MEDIA PREVIEW ================= */}

      {preview && (
        <div
          className="overlay"
          onClick={() => setPreview(null)}
        >
          <div
            className="preview"
            onClick={e => e.stopPropagation()}
          >
            <button
              onClick={() => setPreview(null)}
            >
              Close ✕
            </button>

            <Media
              f={preview}
              token={session.token}
              full
            />

            <p>{preview.name}</p>
          </div>
        </div>
      )}
    </div>
  );
}

// ================= MEDIA PREVIEW =================

function Media({
  f,
  token,
  onPreview,
  full = false
}) {
  const [url, setUrl] = useState("");
  const [err, setErr] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl;

    setUrl("");
    setErr(false);

    request("/files/" + f.id + "/content", {
      token,
      blob: true
    })
      .then(blob => {
        if (active) {
          objectUrl = URL.createObjectURL(blob);
          setUrl(objectUrl);
        }
      })
      .catch(() => {
        if (active) setErr(true);
      });

    return () => {
      active = false;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [f.id, token]);

  const media = err ? (
    "Preview unavailable"
  ) : !url ? (
    "Loading..."
  ) : f.media_type?.startsWith("video/") ? (
    <video
      src={url}
      controls={full}
      muted={!full}
      preload="metadata"
    />
  ) : (
    <img src={url} alt={f.name} />
  );

  return full ? (
    <div>{media}</div>
  ) : (
    <button
      className="thumb"
      onClick={onPreview}
    >
      {media}
    </button>
  );
}

// ================= CINEMATIC ENTRY =================

function EntryPage() {
  const [entered, setEntered] = useState(false);

  return entered ? (
    <App />
  ) : (
    <CinematicEntry
      onEnter={() => setEntered(true)}
    />
  );
}

// ================= START APPLICATION =================

createRoot(
  document.getElementById("root")
).render(<EntryPage />);