import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAToWpOmsV3HGLjMgaYLuoA6vskTFS_ra8",
  authDomain: "smart-garden-b1d7a.firebaseapp.com",
  projectId: "smart-garden-b1d7a",
  storageBucket: "smart-garden-b1d7a.firebasestorage.app",
  messagingSenderId: "276509188994",
  appId: "1:276509188994:web:e87ff97567f8c68788a59b",
  measurementId: "G-6P9F4V8PCQ"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);