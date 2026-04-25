import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCph-l2BZwO9JKZRM3d4pj0gK6W-YO_xUY",
  authDomain: "myreactapp-d52de.firebaseapp.com",
  projectId: "myreactapp-d52de",
  storageBucket: "myreactapp-d52de.firebasestorage.app",
  messagingSenderId: "423742834182",
  appId: "1:423742834182:web:5fe90392dd6a5477556587",
  measurementId: "G-JQE9T3MB8M"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
