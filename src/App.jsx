import React, { useState } from "react";
import CinematicEntry from "./components/CinematicEntry";
import GalleryLogin from "./components/GalleryLogin";


function App() {
  const [entered, setEntered] = useState(false);

  return (
    <>
      {!entered ? (
        <CinematicEntry
          onEnter={() => setEntered(true)}
        />
      ) : (
        <GalleryLogin />
      )}
    </>
  );
}

export default App;