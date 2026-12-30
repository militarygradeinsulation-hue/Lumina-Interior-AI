import { initializeApp, getApps } from "firebase/app";
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged,
  User 
} from "firebase/auth";
import { 
  getFirestore, 
  doc, 
  setDoc, 
  getDoc, 
  collection, 
  query, 
  where, 
  getDocs,
  onSnapshot,
  Timestamp,
  updateDoc,
  deleteDoc,
  addDoc
} from "firebase/firestore";

// These will be populated by the platform when the user adds their config
const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID
};

let app: any;
let auth: any;
let db: any;

function initFirebase() {
  if (!app && typeof window !== 'undefined') {
    if (!firebaseConfig.apiKey) {
      console.warn("Firebase config is missing. Please set environment variables.");
      return null;
    }
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  }
  return { app, auth, db };
}

export const signInWithGoogle = async () => {
  const { auth } = initFirebase() || {};
  if (!auth) return;
  const provider = new GoogleAuthProvider();
  try {
    const result = await signInWithPopup(auth, provider);
    const user = result.user;
    
    // Create or update user profile in Firestore
    const userDocRef = doc(db, 'users', user.uid);
    await setDoc(userDocRef, {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
      createdAt: Timestamp.now(),
    }, { merge: true });
    
    return user;
  } catch (error) {
    console.error("Auth error:", error);
    throw error;
  }
};

export const logout = async () => {
  const { auth } = initFirebase() || {};
  if (!auth) return;
  await signOut(auth);
};

export const subscribeToAuth = (callback: (user: User | null) => void) => {
  const { auth } = initFirebase() || {};
  if (!auth) return () => {};
  return onAuthStateChanged(auth, callback);
};

// Firestore Helpers
export const saveProject = async (userId: string, projectData: any) => {
  const { db } = initFirebase() || {};
  if (!db) return;
  
  const projectId = projectData.id || `proj_${Date.now()}`;
  const projectRef = doc(db, 'projects', projectId);
  
  const payload = {
    ...projectData,
    id: projectId,
    userId,
    updatedAt: Timestamp.now(),
    createdAt: projectData.createdAt || Timestamp.now()
  };
  
  await setDoc(projectRef, payload, { merge: true });
  return projectId;
};

export const getProjects = async (userId: string) => {
  const { db } = initFirebase() || {};
  if (!db) return [];
  
  const q = query(collection(db, 'projects'), where('userId', '==', userId));
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => doc.data());
};

export const subscribeToProjects = (userId: string, callback: (projects: any[]) => void) => {
  const { db } = initFirebase() || {};
  if (!db) return () => {};
  
  const q = query(collection(db, 'projects'), where('userId', '==', userId));
  return onSnapshot(q, (snapshot) => {
    const projects = snapshot.docs.map(doc => doc.data());
    callback(projects);
  });
};
