import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCOgpsxUnST1niuZl84ehz1mynn3W96KNA",
  authDomain: "ir-analysis-pro.firebaseapp.com",
  projectId: "ir-analysis-pro",
  storageBucket: "ir-analysis-pro.firebasestorage.app",
  messagingSenderId: "464915378863",
  appId: "1:464915378863:web:c2d428c667bc44a3395a5a",
  measurementId: "G-1RGYKZ9ER1"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore (Database)
export const db = getFirestore(app);

// Initialize Firebase Auth
export const auth = getAuth(app);
