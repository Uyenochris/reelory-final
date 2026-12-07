import { initializeApp } from 'firebase/app';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, signInAnonymously, signOut,
  sendPasswordResetEmail
} from 'firebase/auth';
import {
  getFirestore, collection, doc, setDoc, updateDoc, deleteDoc,
  onSnapshot, serverTimestamp
} from 'firebase/firestore';
import { itemKey } from './helpers.js';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID
};

export const firebaseReady = Boolean(config.apiKey && config.authDomain && config.projectId && config.appId);
const app = firebaseReady ? initializeApp(config) : null;
const auth = app ? getAuth(app) : null;
const db = app ? getFirestore(app) : null;

export function watchUser(callback) {
  if (!auth) { callback(null); return () => {}; }
  return onAuthStateChanged(auth, callback);
}

export function logIn(email, password) {
  return signInWithEmailAndPassword(auth, email, password);
}

export function signUp(email, password) {
  return createUserWithEmailAndPassword(auth, email, password);
}

export function browseAsGuest() {
  return signInAnonymously(auth);
}

export function logOut() {
  return signOut(auth);
}

export function resetPassword(email) {
  return sendPasswordResetEmail(auth, email);
}

function watchlist(uid) {
  return collection(db, 'users', uid, 'watchlist');
}

function watchlistItem(uid, id) {
  return doc(db, 'users', uid, 'watchlist', id);
}

export function watchMovies(uid, onItems, onError) {
  return onSnapshot(watchlist(uid), (snapshot) => {
    onItems(snapshot.docs.map((document) => document.data()));
  }, onError);
}

// CREATE: Add a movie to Firestore. The movie ID also prevents duplicates.
export async function addMovie(uid, movie, status) {
  const item = {
    ...movie,
    status,
    rating: 0,
    notes: '',
    season: 1,
    episode: 1,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
  await setDoc(watchlistItem(uid, itemKey(movie)), item);
}

// UPDATE: Save the watch status, rating, notes, and TV progress.
export async function changeMovie(uid, movie, changes) {
  await updateDoc(watchlistItem(uid, itemKey(movie)), {
    ...changes,
    updatedAt: serverTimestamp()
  });
}

// DELETE: Remove a saved movie from Firestore.
export function removeMovie(uid, movie) {
  return deleteDoc(watchlistItem(uid, itemKey(movie)));
}
