import {signInWithPopup,signInWithCredential,GoogleAuthProvider,signOut} from 'firebase/auth';
import {Capacitor} from '@capacitor/core';import {FirebaseAuthentication} from '@capacitor-firebase/authentication';
import {auth} from './firebase';
/** Google login: native account picker inside the Android app, popup on the web (Google blocks popups in app WebViews). */
export async function signInWithGoogle(){
 if(Capacitor.isNativePlatform()){
  const r=await FirebaseAuthentication.signInWithGoogle();
  await signInWithCredential(auth,GoogleAuthProvider.credential(r.credential?.idToken??null));
  return;}
 await signInWithPopup(auth,new GoogleAuthProvider());}
export async function signOutEverywhere(){
 await signOut(auth);
 if(Capacitor.isNativePlatform())await FirebaseAuthentication.signOut();}
