(()=>{var e={};e.id=5368,e.ids=[5368],e.modules={4505:(e,t,a)=>{var r={"./ar.json":[9833,9833],"./en.json":[7065,7065]};function s(e){if(!a.o(r,e))return Promise.resolve().then(()=>{var t=Error("Cannot find module '"+e+"'");throw t.code="MODULE_NOT_FOUND",t});var t=r[e],s=t[0];return a.e(t[1]).then(()=>a.t(s,19))}s.keys=()=>Object.keys(r),s.id=4505,e.exports=s},7849:e=>{"use strict";e.exports=require("next/dist/client/components/action-async-storage.external")},2934:e=>{"use strict";e.exports=require("next/dist/client/components/action-async-storage.external.js")},5403:e=>{"use strict";e.exports=require("next/dist/client/components/request-async-storage.external")},4580:e=>{"use strict";e.exports=require("next/dist/client/components/request-async-storage.external.js")},4749:e=>{"use strict";e.exports=require("next/dist/client/components/static-generation-async-storage.external")},5869:e=>{"use strict";e.exports=require("next/dist/client/components/static-generation-async-storage.external.js")},399:e=>{"use strict";e.exports=require("next/dist/compiled/next-server/app-page.runtime.prod.js")},7756:(e,t,a)=>{"use strict";a.r(t),a.d(t,{GlobalError:()=>i.a,__next_app__:()=>u,originalPathname:()=>c,pages:()=>p,routeModule:()=>m,tree:()=>d}),a(735),a(4773),a(7824);var r=a(3282),s=a(5736),n=a(3906),i=a.n(n),o=a(6880),l={};for(let e in o)0>["default","tree","pages","GlobalError","originalPathname","__next_app__","routeModule"].indexOf(e)&&(l[e]=()=>o[e]);a.d(t,l);let d=["",{children:["maintenance",{children:["__PAGE__",{},{page:[()=>Promise.resolve().then(a.bind(a,735)),"/var/apps/garage-erp/apps/web/src/app/maintenance/page.tsx"]}]},{}]},{layout:[()=>Promise.resolve().then(a.bind(a,4773)),"/var/apps/garage-erp/apps/web/src/app/layout.tsx"],"not-found":[()=>Promise.resolve().then(a.t.bind(a,7824,23)),"next/dist/client/components/not-found-error"]}],p=["/var/apps/garage-erp/apps/web/src/app/maintenance/page.tsx"],c="/maintenance/page",u={require:a,loadChunk:()=>Promise.resolve()},m=new r.AppPageRouteModule({definition:{kind:s.x.APP_PAGE,page:"/maintenance/page",pathname:"/maintenance",bundlePath:"",filename:"",appPaths:[]},userland:{loaderTree:d}})},3196:(e,t,a)=>{Promise.resolve().then(a.bind(a,4093))},5460:(e,t,a)=>{Promise.resolve().then(a.bind(a,3592)),Promise.resolve().then(a.bind(a,8488))},9886:(e,t,a)=>{Promise.resolve().then(a.t.bind(a,4424,23)),Promise.resolve().then(a.t.bind(a,7752,23)),Promise.resolve().then(a.t.bind(a,5275,23)),Promise.resolve().then(a.t.bind(a,9842,23)),Promise.resolve().then(a.t.bind(a,1633,23)),Promise.resolve().then(a.t.bind(a,7623,23))},4093:(e,t,a)=>{"use strict";a.r(t),a.d(t,{default:()=>l});var r=a(3227),s=a(3677);let n=Date.parse("2026-06-16T00:00:00+04:00"),i=Date.parse("2026-06-15T00:00:00+04:00"),o=["Every breakdown is a setup for a comeback.","A well-tuned engine, like a well-run shop, runs quietly and never quits.","Patience is also a form of action.","The road to reliability is paved with good maintenance.","Slow is smooth, and smooth is fast.","Great things take a little time — and a quick restart.","Quality is not an act, it is a habit.","We are tightening the last bolt. Almost there."];function l(){let[e,t]=(0,s.useState)(0),[a,l]=(0,s.useState)(null);return(0,r.jsxs)("main",{className:"wrap",children:[(0,r.jsxs)("div",{className:"card",children:[r.jsx("div",{className:"brand",children:"KAS ERP"}),r.jsx("h1",{className:"title",children:"Server Restarting"}),r.jsx("p",{className:"subtitle",children:"الخادم قيد إعادة التشغيل"}),r.jsx("div",{className:"divider",children:r.jsx("span",{className:"bar"})}),(0,r.jsxs)("p",{className:"msg",children:["We’re performing a quick restart and will be back shortly.",r.jsx("br",{}),r.jsx("span",{className:"muted",children:"سنعود قريباً — شكراً لصبركم"})]}),(0,r.jsxs)("div",{className:"quote",children:["“",o[e],"”"]},e),r.jsx("div",{className:"countdown",children:null!==a&&a>0?(0,r.jsxs)(r.Fragment,{children:[r.jsx("div",{className:"progress",children:r.jsx("span",{className:"fill",style:{width:`${Math.min(100,Math.max(0,(n-a-i)/(n-i)*100))}%`}})}),r.jsx("span",{className:"muted",children:"Back online tonight at 12:00 AM"})]}):r.jsx("span",{className:"muted",children:"Coming back online…"})})]}),r.jsx("style",{children:`
        .wrap {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
          background: radial-gradient(1200px 600px at 50% -10%, #1f2937 0%, #0b0f17 60%, #060912 100%);
          color: #e5e7eb;
          font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
        }
        .card {
          width: 100%;
          max-width: 460px;
          text-align: center;
          background: rgba(17, 24, 39, 0.6);
          border: 1px solid rgba(255,255,255,0.06);
          border-radius: 20px;
          padding: 40px 28px;
          box-shadow: 0 24px 60px rgba(0,0,0,0.45);
          backdrop-filter: blur(6px);
        }
        .brand {
          text-align: center;
          margin-bottom: 22px;
          font-size: 52px;
          font-weight: 900;
          letter-spacing: 2px;
          line-height: 1;
          color: #fff;
          text-shadow: 0 6px 22px rgba(220,38,38,0.45);
          animation: pulse 2.4s ease-in-out infinite;
        }
        .title {
          margin: 0;
          font-size: 26px;
          font-weight: 700;
          letter-spacing: 0.2px;
          color: #fff;
        }
        .subtitle {
          margin: 6px 0 0;
          font-size: 16px;
          color: #9ca3af;
        }
        .divider {
          position: relative;
          height: 4px;
          margin: 26px auto;
          width: 100%;
          background: rgba(255,255,255,0.08);
          border-radius: 999px;
          overflow: hidden;
        }
        .bar {
          position: absolute;
          top: 0;
          left: 0;
          height: 100%;
          width: 40%;
          border-radius: 999px;
          background: linear-gradient(90deg, transparent, #dc2626, #f87171, transparent);
          animation: slide 1.4s ease-in-out infinite;
        }
        .msg {
          margin: 0 0 22px;
          font-size: 15px;
          line-height: 1.7;
          color: #cbd5e1;
        }
        .muted { color: #94a3b8; font-size: 13px; }
        .quote {
          min-height: 48px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-style: italic;
          font-size: 15px;
          color: #e2e8f0;
          padding: 0 6px;
          animation: fade 0.6s ease;
        }
        .countdown {
          margin-top: 22px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          align-items: center;
        }
        .progress {
          width: 100%;
          height: 10px;
          background: rgba(255,255,255,0.08);
          border-radius: 999px;
          overflow: hidden;
        }
        .fill {
          display: block;
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #dc2626, #f87171);
          box-shadow: 0 0 12px rgba(220,38,38,0.5);
          transition: width 1s linear;
        }
        @keyframes slide {
          0%   { left: -40%; }
          100% { left: 100%; }
        }
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50%      { transform: scale(1.05); opacity: 0.85; }
        }
        @keyframes fade {
          from { opacity: 0; transform: translateY(4px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `})]})}},3592:(e,t,a)=>{"use strict";a.d(t,{Providers:()=>o});var r=a(3227),s=a(6350),n=a(4455),i=a(3677);function o({children:e}){let[t]=(0,i.useState)(()=>new s.S({defaultOptions:{queries:{staleTime:3e4,refetchOnWindowFocus:!1}}}));return r.jsx(n.aH,{client:t,children:e})}},4773:(e,t,a)=>{"use strict";a.r(t),a.d(t,{default:()=>x,metadata:()=>m,viewport:()=>g});var r=a(9013),s=a(4267),n=a(4709),i=a(7474),o=a(7419),l=a(3189);let d=(0,l.createProxy)(String.raw`/var/apps/garage-erp/apps/web/src/app/providers.tsx`),{__esModule:p,$$typeof:c}=d;d.default;let u=(0,l.createProxy)(String.raw`/var/apps/garage-erp/apps/web/src/app/providers.tsx#Providers`);a(1603);let m={title:"KAS ERP",description:"Garage operations, accounting, inventory and customer tracking",manifest:"/manifest.webmanifest",appleWebApp:{capable:!0,statusBarStyle:"default",title:"KAS ERP"}},g={themeColor:"#dc2626",width:"device-width",initialScale:1};async function x({children:e}){let t=await (0,n.Z)(),a=await (0,i.Z)(),l=(0,o.t6)(t)?"rtl":"ltr";return r.jsx("html",{lang:t,dir:l,children:(0,r.jsxs)("body",{children:[r.jsx(s.Z,{messages:a,locale:t,children:r.jsx(u,{children:e})}),r.jsx("script",{dangerouslySetInnerHTML:{__html:`
          if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
          }
        `}})]})})}},735:(e,t,a)=>{"use strict";a.r(t),a.d(t,{$$typeof:()=>i,__esModule:()=>n,default:()=>o});var r=a(3189);let s=(0,r.createProxy)(String.raw`/var/apps/garage-erp/apps/web/src/app/maintenance/page.tsx`),{__esModule:n,$$typeof:i}=s;s.default;let o=(0,r.createProxy)(String.raw`/var/apps/garage-erp/apps/web/src/app/maintenance/page.tsx#default`)},7419:(e,t,a)=>{"use strict";a.d(t,{ZW:()=>s,lE:()=>r,t6:()=>n});let r=["en","ar"],s="en";function n(e){return"ar"===e}},8836:(e,t,a)=>{"use strict";a.d(t,{Z:()=>i});var r=a(6186),s=a(9362),n=a(7419);let i=(0,r.Z)(async()=>{let e=(0,s.cookies)(),t=e.get("locale")?.value,r=t&&n.lE.includes(t)?t:n.ZW;return{locale:r,messages:(await a(4505)(`./${r}.json`)).default}})},1603:()=>{}};var t=require("../../webpack-runtime.js");t.C(e);var a=e=>t(t.s=e),r=t.X(0,[5184],()=>a(7756));module.exports=r})();