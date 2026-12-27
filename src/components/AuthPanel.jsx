import {useState} from 'react';
// Provider adapter contract: signIn(email,password), signUp(email,password),
// getAccessToken(), signOut(). Provider owns session refresh and persistence.
export default function AuthPanel({adapter,onAuthenticated}){
 const [mode,setMode]=useState('signin'),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function submit(e){
  e.preventDefault();if(busy||!adapter)return;
  setBusy(true);setMessage('');
  try{
   if(mode==='signup'){
    await adapter.signUp(email,password);
    const token=await adapter.getAccessToken();
    if(token)onAuthenticated?.();else setMessage('Account created. Check your email if confirmation is required.');
   }else{await adapter.signIn(email,password);if(!await adapter.getAccessToken())throw Error('No active session');onAuthenticated?.();}
   setPassword('');
  }catch{setMessage('Unable to continue. Check your details or try again.');}
  finally{setBusy(false);}
 }
 if(!adapter)return <p>Cloud login is not configured. Local chat remains available.</p>;
 return <section aria-label="Cloud account">
  <h2>{mode==='signin'?'Sign in':'Create account'}</h2>
  <form onSubmit={submit}>
   <label>Email<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
   <label>Password<input type="password" autoComplete={mode==='signin'?'current-password':'new-password'} required minLength={8} value={password} onChange={e=>setPassword(e.target.value)}/></label>
   <button disabled={busy} type="submit">{busy?'Please wait…':mode==='signin'?'Sign in':'Sign up'}</button>
  </form>
  <button type="button" onClick={()=>{setMode(mode==='signin'?'signup':'signin');setMessage('');setPassword('');}}>{mode==='signin'?'Create account':'Back to sign in'}</button>
  {message&&<p role="status">{message}</p>}
 </section>;
}
