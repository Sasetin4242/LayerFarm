import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBEuWcPrnx5tvU4aknDyoVffiAVNkbY9Lw",
  authDomain: "layer-farm-a6553.firebaseapp.com",
  projectId: "layer-farm-a6553",
  storageBucket: "layer-farm-a6553.firebasestorage.app",
  messagingSenderId: "778110846862",
  appId: "1:778110846862:web:d5380fdadb122924e786df",
  measurementId: "G-NWE4HPYC80"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const firestore = getFirestore(app);
