import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAdV89U-NcnB6Gj4Up90YfiwgXhcrULiEY",
  authDomain: "master-data-ecb.firebaseapp.com",
  projectId: "master-data-ecb",
  storageBucket: "master-data-ecb.firebasestorage.app",
  messagingSenderId: "254468218540",
  appId: "1:254468218540:web:6e2f416257932275e10909",
  measurementId: "G-0YK01MHCK0"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore (Database)
export const db = getFirestore(app);

// Initialize Firebase Auth
export const auth = getAuth(app);
