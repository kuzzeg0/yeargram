// Load the pinned local bridge only when the page is opened in Telegram.
// Launch parameters select UI integration; they are never authentication.
const launch=new URLSearchParams(location.hash.slice(1));
const inTelegram=['tgWebAppData','tgWebAppVersion','tgWebAppPlatform'].some(key=>launch.has(key))
  ||Boolean(window.TelegramWebviewProxy||window.external?.notify)
  ||(window.parent!==window&&document.referrer.startsWith('https://web.telegram.org/'));
if(inTelegram){
  try{
    await new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=new URL('./assets/vendor/telegram-web-app.js',import.meta.url).href;
      script.integrity='sha384-Vfd/BDDodKSHihoWEYUp7viIzknmkv8bWNw7o3LJsq4ziOpCagWvXEZLJH5cAgh0';
      script.onload=resolve;script.onerror=()=>reject(new Error('Telegram SDK failed integrity or loading checks'));
      document.head.append(script);
    });
  }catch(error){console.warn('Telegram integration unavailable; using browser mode.',error);}
}
await import('./app.js?v=mwyx3x2v');
