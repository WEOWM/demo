// firebaseConfig.ts
import { initializeApp, getApps, getApp } from "firebase/app";
import { getStorage } from "firebase/storage";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBBC3JWGt7PjaOAVntcF584_JLdzAUaLaI",
  authDomain: "fridaystores-df84d.firebaseapp.com",
  projectId: "fridaystores-df84d",
  storageBucket: "fridaystores-df84d.appspot.com",
  messagingSenderId: "275663614882",
  appId: "1:275663614882:web:017069eaaed6d24dbfb8fb",
};

// ✅ Initialize Firebase only if not already initialized
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Firestore & Storage instances
export const db = getFirestore(app);
export const storageInstance = getStorage(app);
