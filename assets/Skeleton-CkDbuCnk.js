import{ba as B,bb as R,ag as f,af as N,D as _,ai as b,bc as j,b3 as E,F as H,aj as O,ax as k,c as V,az as A,bd as p}from"./index-nfXK6UXp.js";let v=!1;function F(){if(B&&window.CSS&&!v&&(v=!0,"registerProperty"in(window==null?void 0:window.CSS)))try{CSS.registerProperty({name:"--n-color-start",syntax:"<color>",inherits:!1,initialValue:"#0000"}),CSS.registerProperty({name:"--n-color-end",syntax:"<color>",inherits:!1,initialValue:"#0000"})}catch{}}function L(e){const{heightSmall:o,heightMedium:i,heightLarge:t,borderRadius:r}=e;return{color:"#eee",colorEnd:"#ddd",borderRadius:r,heightSmall:o,heightMedium:i,heightLarge:t}}const T={common:R,self:L},$=f([N("skeleton",`
 height: 1em;
 width: 100%;
 transition:
 --n-color-start .3s var(--n-bezier),
 --n-color-end .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 animation: 2s skeleton-loading infinite cubic-bezier(0.36, 0, 0.64, 1);
 background-color: var(--n-color-start);
 `),f("@keyframes skeleton-loading",`
 0% {
 background: var(--n-color-start);
 }
 40% {
 background: var(--n-color-end);
 }
 80% {
 background: var(--n-color-start);
 }
 100% {
 background: var(--n-color-start);
 }
 `)]),D=Object.assign(Object.assign({},k.props),{text:Boolean,round:Boolean,circle:Boolean,height:[String,Number],width:[String,Number],size:String,repeat:{type:Number,default:1},animated:{type:Boolean,default:!0},sharp:{type:Boolean,default:!0}}),K=_({name:"Skeleton",inheritAttrs:!1,props:D,setup(e){F();const{mergedClsPrefixRef:o}=O(e),i=k("Skeleton","-skeleton",$,T,e,o);return{mergedClsPrefix:o,style:V(()=>{var t,r;const a=i.value,{common:{cubicBezierEaseInOut:y}}=a,g=a.self,{color:S,colorEnd:w,borderRadius:x}=g;let s;const{circle:l,sharp:z,round:C,width:n,height:c,size:h,text:m,animated:P}=e;h!==void 0&&(s=g[A("height",h)]);const d=l?(t=n??c)!==null&&t!==void 0?t:s:n,u=(r=l?n??c:c)!==null&&r!==void 0?r:s;return{display:m?"inline-block":"",verticalAlign:m?"-0.125em":"",borderRadius:l?"50%":C?"4096px":z?"":x,width:typeof d=="number"?p(d):d,height:typeof u=="number"?p(u):u,animation:P?"":"none","--n-bezier":y,"--n-color-start":S,"--n-color-end":w}})}},render(){const{repeat:e,style:o,mergedClsPrefix:i,$attrs:t}=this,r=b("div",j({class:`${i}-skeleton`,style:o},t));return e>1?b(H,null,E(e,null).map(a=>[r,`
`])):r}});export{K as N};
