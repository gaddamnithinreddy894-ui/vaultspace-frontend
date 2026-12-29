import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDo-2r-Ty3PuvyET531njgxIb9haIntvmA",
  authDomain: "vaultsapce-9af72.firebaseapp.com",
  projectId: "vaultsapce-9af72",
  storageBucket: "vaultsapce-9af72.firebasestorage.app",
  messagingSenderId: "873712846341",
  appId: "1:873712846341:web:32368c8ec4063692a53e6c",
  measurementId: "G-4CDNR237YZ"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

export default app;