App client: ris-dev-jobsearch-dev-client
  Info

Delete

View login page
App client information
Edit

App client name

ris-dev-jobsearch-dev-client

Client ID

5hb3f6dj5ialg77jf4blur9g6g

Client secret

-

Authentication flows

Secure remote password (SRP)

Custom authentication flows from Lambda triggers

Get user tokens from existing authenticated sessions

Authentication flow session duration

3 minutes

Refresh token expiration

30 day(s)

Access token expiration

1 hour(s)

ID token expiration

1 hour(s)

Advanced authentication settings

Enable token revocation

Created time

October 22, 2026 at 11:48 GMT+2

Last updated time

October 23, 2026 at 16:43 GMT+2
- Quick setup guide
- Attribute permissions
- Login pages
- Threat protection
- Analytics
Quick setup guide
What's the development platform for your application?
1. Android Icon
   Android
2. Angular Icon
   Angular
3. iOS Icon
   iOS
4. Golang Icon
   Golang
5. Java Icon
   Java
6. JavaScript Icon
   JavaScript
7. Python Icon
   Python
8. React Icon
   React
9. NodeJS Icon
   NodeJS
Add the example code to your application
1

Configure your user pool app client with allowed callback URLs, logout URLs, and the scopes that you want to request, for example openid and profile. Learn more 

2

Install the oidc-client-ts  and react-oidc-context  libraries.

npm install oidc-client-ts react-oidc-context --save

3

Configure react-oidc-context with the OIDC properties of your user pool.

// index.js import React from "react"; import ReactDOM from "react-dom/client"; import App from "./App"; import { AuthProvider } from "react-oidc-context";  const cognitoAuthConfig = {   authority: "https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_ZURSMpD2O",   client_id: "5hb3f6dj5ialg77jf4blur9g6g",   redirect_uri: "http://localhost:5173/auth/callback",   response_type: "code",   scope: "email openid profile", };  const root = ReactDOM.createRoot(document.getElementById("root"));  // wrap the application with AuthProvider root.render(   <React.StrictMode>     <AuthProvider {...cognitoAuthConfig}>       <App />     </AuthProvider>   </React.StrictMode> );

4

Generate a sign-in button that initiates an authorization request with your user pool OIDC provider, and a sign-out button that initiates a logout request.

// App.js  import { useAuth } from "react-oidc-context";  function App() {   const auth = useAuth();    const signOutRedirect = () => {     const clientId = "5hb3f6dj5ialg77jf4blur9g6g";     const logoutUri = "http://localhost:5173/";     const cognitoDomain = "https://ris-dev-jobsearch-dev.auth.eu-central-1.amazoncognito.com";     window.location.href = `${cognitoDomain}/logout?client_id=${clientId}&logout_uri=${encodeURIComponent(logoutUri)}`;   };    if (auth.isLoading) {     return <div>Loading...</div>;   }    if (auth.error) {     return <div>Encountering error... {auth.error.message}</div>;   }    if (auth.isAuthenticated) {     return (       <div>         <pre> Hello: {auth.user?.profile.email} </pre>         <pre> ID Token: {auth.user?.id_token} </pre>         <pre> Access Token: {auth.user?.access_token} </pre>         <pre> Refresh Token: {auth.user?.refresh_token} </pre>          <button onClick={() => auth.removeUser()}>Sign out</button>       </div>     );   }    return (     <div>       <button onClick={() => auth.signinRedirect()}>Sign in</button>       <button onClick={() => signOutRedirect()}>Sign out</button>     </div>   ); }  export default App;



Quick setup guide
What's the development platform for your application?
1. Android Icon
   Android
2. Angular Icon
   Angular
3. iOS Icon
   iOS
4. Golang Icon
   Golang
5. Java Icon
   Java
6. JavaScript Icon
   JavaScript
7. Python Icon
   Python
8. React Icon
   React
9. NodeJS Icon
   NodeJS
Add the example code to your application
1

Configure your user pool app client with allowed callback URLs, logout URLs, and the scopes that you want to request, for example openid and profile. Learn more 

2

Install the oidc-client-ts  library.

npm install oidc-client-ts --save

3

Configure oidc-client-ts with the OIDC properties of your user pool.

import { UserManager } from "oidc-client-ts";  const cognitoAuthConfig = {     authority: "https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_ZURSMpD2O",     client_id: "5hb3f6dj5ialg77jf4blur9g6g",     redirect_uri: "http://localhost:5173/auth/callback",     response_type: "code",     scope: "email openid profile" };  // create a UserManager instance export const userManager = new UserManager({     ...cognitoAuthConfig, });  export async function signOutRedirect () {     const clientId = "5hb3f6dj5ialg77jf4blur9g6g";     const logoutUri = "http://localhost:5173/";     const cognitoDomain = "https://ris-dev-jobsearch-dev.auth.eu-central-1.amazoncognito.com";     window.location.href = `${cognitoDomain}/logout?client_id=${clientId}&logout_uri=${encodeURIComponent(logoutUri)}`; };

4

Generate a sign-in button that initiates an authorization request with your user pool OIDC provider.

// add sign-in button <div>     <button id="signIn">Sign In</button> </div>  <script type="module">     import { userManager } from "./main.js";      document.getElementById("signIn").addEventListener("click", async () => {         await userManager.signinRedirect();     }); </script>

5

Set up a callback handler at the redirect_uri route. A successful sign-in produces a user object with ID, access, and refresh tokens.

<div>     Hello: <pre id="email"></pre>     Access token: <pre id="access-token"></pre>     ID token: <pre id="id-token"></pre>     Refresh token: <pre id="refresh-token"></pre> </div>  <script type="module">     import { userManager } from "./main.js";      userManager.signinCallback().then(function (user) {         document.getElementById("email").textContent = user.profile?.email;         document.getElementById("access-token").textContent = user.access_token;         document.getElementById("id-token").textContent = user.id_token;         document.getElementById("refresh-token").textContent = user.refresh_token;     }); </script>

6

Generate a sign-out button that redirects to the logout endpoint of your user pool.

// add sign-out button <div>     <button id="signOut">Log out</button> </div>  <script type="module">     import { signOutRedirect } from "./main.js";      document.getElementById("signOut").addEventListener("click", async () => {         await signOutRedirect();     }); </script>
