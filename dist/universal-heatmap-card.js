/**
* @license
* Copyright 2019 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
var e=globalThis,t=e.ShadowRoot&&(void 0===e.ShadyCSS||e.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,i=Symbol(),s=new WeakMap,r=class{constructor(e,t,s){if(this._$cssResult$=!0,s!==i)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o;const i=this.t;if(t&&void 0===e){const t=void 0!==i&&1===i.length;t&&(e=s.get(i)),void 0===e&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),t&&s.set(i,e))}return e}toString(){return this.cssText}},n=(e,...t)=>{const s=1===e.length?e[0]:t.reduce((t,i,s)=>t+(e=>{if(!0===e._$cssResult$)return e.cssText;if("number"==typeof e)return e;throw Error("Value passed to 'css' function must be a 'css' function result: "+e+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+e[s+1],e[0]);return new r(s,e,i)},a=t?e=>e:e=>e instanceof CSSStyleSheet?(e=>{let t="";for(const i of e.cssRules)t+=i.cssText;return(e=>new r("string"==typeof e?e:e+"",void 0,i))(t)})(e):e,{is:o,defineProperty:l,getOwnPropertyDescriptor:c,getOwnPropertyNames:u,getOwnPropertySymbols:h,getPrototypeOf:d}=Object,m=globalThis,g=m.trustedTypes,p=g?g.emptyScript:"",f=m.reactiveElementPolyfillSupport,_=(e,t)=>e,v={toAttribute(e,t){switch(t){case Boolean:e=e?p:null;break;case Object:case Array:e=null==e?e:JSON.stringify(e)}return e},fromAttribute(e,t){let i=e;switch(t){case Boolean:i=null!==e;break;case Number:i=null===e?null:Number(e);break;case Object:case Array:try{i=JSON.parse(e)}catch(e){i=null}}return i}},y=(e,t)=>!o(e,t),b={attribute:!0,type:String,converter:v,reflect:!1,useDefault:!1,hasChanged:y};Symbol.metadata??=Symbol("metadata"),m.litPropertyMetadata??=new WeakMap;var w=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=b){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){const i=Symbol(),s=this.getPropertyDescriptor(e,i,t);void 0!==s&&l(this.prototype,e,s)}}static getPropertyDescriptor(e,t,i){const{get:s,set:r}=c(this.prototype,e)??{get(){return this[t]},set(e){this[t]=e}};return{get:s,set(t){const n=s?.call(this);r?.call(this,t),this.requestUpdate(e,n,i)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??b}static _$Ei(){if(this.hasOwnProperty(_("elementProperties")))return;const e=d(this);e.finalize(),void 0!==e.l&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(_("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(_("properties"))){const e=this.properties,t=[...u(e),...h(e)];for(const i of t)this.createProperty(i,e[i])}const e=this[Symbol.metadata];if(null!==e){const t=litPropertyMetadata.get(e);if(void 0!==t)for(const[e,i]of t)this.elementProperties.set(e,i)}this._$Eh=new Map;for(const[t,i]of this.elementProperties){const e=this._$Eu(t,i);void 0!==e&&this._$Eh.set(e,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){const t=[];if(Array.isArray(e)){const i=new Set(e.flat(1/0).reverse());for(const e of i)t.unshift(a(e))}else void 0!==e&&t.push(a(e));return t}static _$Eu(e,t){const i=t.attribute;return!1===i?void 0:"string"==typeof i?i:"string"==typeof e?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),void 0!==this.renderRoot&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){const e=new Map,t=this.constructor.elementProperties;for(const i of t.keys())this.hasOwnProperty(i)&&(e.set(i,this[i]),delete this[i]);e.size>0&&(this._$Ep=e)}createRenderRoot(){const i=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return((i,s)=>{if(t)i.adoptedStyleSheets=s.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(const t of s){const s=document.createElement("style"),r=e.litNonce;void 0!==r&&s.setAttribute("nonce",r),s.textContent=t.cssText,i.appendChild(s)}})(i,this.constructor.elementStyles),i}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,i){this._$AK(e,i)}_$ET(e,t){const i=this.constructor.elementProperties.get(e),s=this.constructor._$Eu(e,i);if(void 0!==s&&!0===i.reflect){const r=(void 0!==i.converter?.toAttribute?i.converter:v).toAttribute(t,i.type);this._$Em=e,null==r?this.removeAttribute(s):this.setAttribute(s,r),this._$Em=null}}_$AK(e,t){const i=this.constructor,s=i._$Eh.get(e);if(void 0!==s&&this._$Em!==s){const e=i.getPropertyOptions(s),r="function"==typeof e.converter?{fromAttribute:e.converter}:void 0!==e.converter?.fromAttribute?e.converter:v;this._$Em=s;const n=r.fromAttribute(t,e.type);this[s]=n??this._$Ej?.get(s)??n,this._$Em=null}}requestUpdate(e,t,i,s=!1,r){if(void 0!==e){const n=this.constructor;if(!1===s&&(r=this[e]),i??=n.getPropertyOptions(e),!((i.hasChanged??y)(r,t)||i.useDefault&&i.reflect&&r===this._$Ej?.get(e)&&!this.hasAttribute(n._$Eu(e,i))))return;this.C(e,t,i)}!1===this.isUpdatePending&&(this._$ES=this._$EP())}C(e,t,{useDefault:i,reflect:s,wrapped:r},n){i&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,n??t??this[e]),!0!==r||void 0!==n)||(this._$AL.has(e)||(this.hasUpdated||i||(t=void 0),this._$AL.set(e,t)),!0===s&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}const e=this.scheduleUpdate();return null!=e&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(const[e,t]of this._$Ep)this[e]=t;this._$Ep=void 0}const e=this.constructor.elementProperties;if(e.size>0)for(const[t,i]of e){const{wrapped:e}=i,s=this[t];!0!==e||this._$AL.has(t)||void 0===s||this.C(t,void 0,i,s)}}let e=!1;const t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(e=>e.hostUpdate?.()),this.update(t)):this._$EM()}catch(t){throw e=!1,this._$EM(),t}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(e){}firstUpdated(e){}};w.elementStyles=[],w.shadowRootOptions={mode:"open"},w[_("elementProperties")]=new Map,w[_("finalized")]=new Map,f?.({ReactiveElement:w}),(m.reactiveElementVersions??=[]).push("2.1.2");
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
var x=globalThis,$=e=>e,k=x.trustedTypes,A=k?k.createPolicy("lit-html",{createHTML:e=>e}):void 0,M="$lit$",S=`lit$${Math.random().toFixed(9).slice(2)}$`,E="?"+S,C=`<${E}>`,T=document,N=()=>T.createComment(""),F=e=>null===e||"object"!=typeof e&&"function"!=typeof e,z=Array.isArray,L="[ \t\n\f\r]",D=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,O=/-->/g,I=/>/g,H=RegExp(`>|${L}(?:([^\\s"'>=/]+)(${L}*=${L}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`,"g"),P=/'/g,R=/"/g,U=/^(?:script|style|textarea|title)$/i,q=e=>(t,...i)=>({_$litType$:e,strings:t,values:i}),B=q(1),W=(q(2),q(3),Symbol.for("lit-noChange")),j=Symbol.for("lit-nothing"),K=new WeakMap,V=T.createTreeWalker(T,129);function Y(e,t){if(!z(e)||!e.hasOwnProperty("raw"))throw Error("invalid template strings array");return void 0!==A?A.createHTML(t):t}var X=(e,t)=>{const i=e.length-1,s=[];let r,n=2===t?"<svg>":3===t?"<math>":"",a=D;for(let o=0;o<i;o++){const t=e[o];let i,l,c=-1,u=0;for(;u<t.length&&(a.lastIndex=u,l=a.exec(t),null!==l);)u=a.lastIndex,a===D?"!--"===l[1]?a=O:void 0!==l[1]?a=I:void 0!==l[2]?(U.test(l[2])&&(r=RegExp("</"+l[2],"g")),a=H):void 0!==l[3]&&(a=H):a===H?">"===l[0]?(a=r??D,c=-1):void 0===l[1]?c=-2:(c=a.lastIndex-l[2].length,i=l[1],a=void 0===l[3]?H:'"'===l[3]?R:P):a===R||a===P?a=H:a===O||a===I?a=D:(a=H,r=void 0);const h=a===H&&e[o+1].startsWith("/>")?" ":"";n+=a===D?t+C:c>=0?(s.push(i),t.slice(0,c)+M+t.slice(c)+S+h):t+S+(-2===c?o:h)}return[Y(e,n+(e[i]||"<?>")+(2===t?"</svg>":3===t?"</math>":"")),s]},G=class e{constructor({strings:t,_$litType$:i},s){let r;this.parts=[];let n=0,a=0;const o=t.length-1,l=this.parts,[c,u]=X(t,i);if(this.el=e.createElement(c,s),V.currentNode=this.el.content,2===i||3===i){const e=this.el.content.firstChild;e.replaceWith(...e.childNodes)}for(;null!==(r=V.nextNode())&&l.length<o;){if(1===r.nodeType){if(r.hasAttributes())for(const e of r.getAttributeNames())if(e.endsWith(M)){const t=u[a++],i=r.getAttribute(e).split(S),s=/([.?@])?(.*)/.exec(t);l.push({type:1,index:n,name:s[2],strings:i,ctor:"."===s[1]?te:"?"===s[1]?ie:"@"===s[1]?se:ee}),r.removeAttribute(e)}else e.startsWith(S)&&(l.push({type:6,index:n}),r.removeAttribute(e));if(U.test(r.tagName)){const e=r.textContent.split(S),t=e.length-1;if(t>0){r.textContent=k?k.emptyScript:"";for(let i=0;i<t;i++)r.append(e[i],N()),V.nextNode(),l.push({type:2,index:++n});r.append(e[t],N())}}}else if(8===r.nodeType)if(r.data===E)l.push({type:2,index:n});else{let e=-1;for(;-1!==(e=r.data.indexOf(S,e+1));)l.push({type:7,index:n}),e+=S.length-1}n++}}static createElement(e,t){const i=T.createElement("template");return i.innerHTML=e,i}};function J(e,t,i=e,s){if(t===W)return t;let r=void 0!==s?i._$Co?.[s]:i._$Cl;const n=F(t)?void 0:t._$litDirective$;return r?.constructor!==n&&(r?._$AO?.(!1),void 0===n?r=void 0:(r=new n(e),r._$AT(e,i,s)),void 0!==s?(i._$Co??=[])[s]=r:i._$Cl=r),void 0!==r&&(t=J(e,r._$AS(e,t.values),r,s)),t}var Q=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){const{el:{content:t},parts:i}=this._$AD,s=(e?.creationScope??T).importNode(t,!0);V.currentNode=s;let r=V.nextNode(),n=0,a=0,o=i[0];for(;void 0!==o;){if(n===o.index){let t;2===o.type?t=new Z(r,r.nextSibling,this,e):1===o.type?t=new o.ctor(r,o.name,o.strings,this,e):6===o.type&&(t=new re(r,this,e)),this._$AV.push(t),o=i[++a]}n!==o?.index&&(r=V.nextNode(),n++)}return V.currentNode=T,s}p(e){let t=0;for(const i of this._$AV)void 0!==i&&(void 0!==i.strings?(i._$AI(e,i,t),t+=i.strings.length-2):i._$AI(e[t])),t++}},Z=class e{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,i,s){this.type=2,this._$AH=j,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=i,this.options=s,this._$Cv=s?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode;const t=this._$AM;return void 0!==t&&11===e?.nodeType&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=J(this,e,t),F(e)?e===j||null==e||""===e?(this._$AH!==j&&this._$AR(),this._$AH=j):e!==this._$AH&&e!==W&&this._(e):void 0!==e._$litType$?this.$(e):void 0!==e.nodeType?this.T(e):(e=>z(e)||"function"==typeof e?.[Symbol.iterator])(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==j&&F(this._$AH)?this._$AA.nextSibling.data=e:this.T(T.createTextNode(e)),this._$AH=e}$(e){const{values:t,_$litType$:i}=e,s="number"==typeof i?this._$AC(e):(void 0===i.el&&(i.el=G.createElement(Y(i.h,i.h[0]),this.options)),i);if(this._$AH?._$AD===s)this._$AH.p(t);else{const e=new Q(s,this),i=e.u(this.options);e.p(t),this.T(i),this._$AH=e}}_$AC(e){let t=K.get(e.strings);return void 0===t&&K.set(e.strings,t=new G(e)),t}k(t){z(this._$AH)||(this._$AH=[],this._$AR());const i=this._$AH;let s,r=0;for(const n of t)r===i.length?i.push(s=new e(this.O(N()),this.O(N()),this,this.options)):s=i[r],s._$AI(n),r++;r<i.length&&(this._$AR(s&&s._$AB.nextSibling,r),i.length=r)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){const t=$(e).nextSibling;$(e).remove(),e=t}}setConnected(e){void 0===this._$AM&&(this._$Cv=e,this._$AP?.(e))}},ee=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,i,s,r){this.type=1,this._$AH=j,this._$AN=void 0,this.element=e,this.name=t,this._$AM=s,this.options=r,i.length>2||""!==i[0]||""!==i[1]?(this._$AH=Array(i.length-1).fill(new String),this.strings=i):this._$AH=j}_$AI(e,t=this,i,s){const r=this.strings;let n=!1;if(void 0===r)e=J(this,e,t,0),n=!F(e)||e!==this._$AH&&e!==W,n&&(this._$AH=e);else{const s=e;let a,o;for(e=r[0],a=0;a<r.length-1;a++)o=J(this,s[i+a],t,a),o===W&&(o=this._$AH[a]),n||=!F(o)||o!==this._$AH[a],o===j?e=j:e!==j&&(e+=(o??"")+r[a+1]),this._$AH[a]=o}n&&!s&&this.j(e)}j(e){e===j?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},te=class extends ee{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===j?void 0:e}},ie=class extends ee{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==j)}},se=class extends ee{constructor(e,t,i,s,r){super(e,t,i,s,r),this.type=5}_$AI(e,t=this){if((e=J(this,e,t,0)??j)===W)return;const i=this._$AH,s=e===j&&i!==j||e.capture!==i.capture||e.once!==i.once||e.passive!==i.passive,r=e!==j&&(i===j||s);s&&this.element.removeEventListener(this.name,this,i),r&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){"function"==typeof this._$AH?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},re=class{constructor(e,t,i){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=i}get _$AU(){return this._$AM._$AU}_$AI(e){J(this,e)}};(0,x.litHtmlPolyfillSupport)?.(G,Z),(x.litHtmlVersions??=[]).push("3.3.3");var ne=globalThis,ae=class extends w{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){const e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){const t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=((e,t,i)=>{const s=i?.renderBefore??t;let r=s._$litPart$;if(void 0===r){const e=i?.renderBefore??null;s._$litPart$=r=new Z(t.insertBefore(N(),e),e,void 0,i??{})}return r._$AI(e),r})(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return W}};
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/ae._$litElement$=!0,ae.finalized=!0,ne.litElementHydrateSupport?.({LitElement:ae}),(0,ne.litElementPolyfillSupport)?.({LitElement:ae}),(ne.litElementVersions??=[]).push("4.2.2");var oe=[{value:13,color:"#315f9d",label:"Cool"},{value:20,color:"#58a4b0",label:"Comfort"},{value:24.5,color:"#f2c14e",label:"Warm"},{value:29.5,color:"#d94841",label:"Hot"}],le=oe.map(e=>({...e,value:e.value+273.15})),ce=[{value:0,color:"#2f6f9f"},{value:50,color:"#5aa469"},{value:75,color:"#f2c14e"},{value:100,color:"#c44536"}],ue=[{value:0,color:"#2f6f9f"},{value:.5,color:"#5aa469"},{value:.75,color:"#f2c14e"},{value:1,color:"#c44536"}],he=[{value:0,color:"#c44536",label:"Low"},{value:35,color:"#f2c14e",label:"Watch"},{value:70,color:"#5aa469",label:"Good"},{value:100,color:"#2f6f9f",label:"Full"}],de={auto:{id:"auto",label:"Auto",range:{days:30},bucket:{interval:"day",value:"mean"},scale:{preset:"auto",stops:[{value:0,color:"#3a6ea5"},{value:.5,color:"#6fbf73"},{value:1,color:"#f6c85f"}]}},temperature:{id:"temperature",label:"Temperature",range:{days:30},bucket:{interval:"day",value:"mean"},scale:{preset:"temperature",unit:"°",stops:[{value:55,color:"#315f9d",label:"Cool"},{value:68,color:"#58a4b0",label:"Comfort"},{value:76,color:"#f2c14e",label:"Warm"},{value:85,color:"#d94841",label:"Hot"}]}},humidity:{id:"humidity",label:"Humidity",range:{days:30},bucket:{interval:"day",value:"mean"},scale:{preset:"humidity",min:0,max:100,unit:"%",stops:ce}},power:{id:"power",label:"Power",range:{days:14},bucket:{interval:"hour",value:"mean"},scale:{preset:"power",stops:ue},highIsBad:!0},energy_delta:{id:"energy_delta",label:"Energy Delta",range:{days:30},bucket:{interval:"day",value:"change"},scale:{preset:"energy_delta",stops:ue}},percent_health:{id:"percent_health",label:"Percent Health",range:{days:90},bucket:{interval:"day",value:"min"},scale:{preset:"percent_health",min:0,max:100,unit:"%",stops:he}},percent_utilization:{id:"percent_utilization",label:"Percent Utilization",range:{days:30},bucket:{interval:"day",value:"mean"},scale:{preset:"percent_utilization",min:0,max:100,unit:"%",stops:ce},highIsBad:!0},filter_life:{id:"filter_life",label:"Filter Life",range:{days:90},bucket:{interval:"day",value:"min"},scale:{preset:"filter_life",min:0,max:100,unit:"%",stops:he}},filter_load:{id:"filter_load",label:"Filter Load",range:{days:90},bucket:{interval:"day",value:"max"},scale:{preset:"filter_load",min:0,max:100,unit:"%",stops:ce},highIsBad:!0},filter_dp:{id:"filter_dp",label:"Filter Differential Pressure",range:{days:30},bucket:{interval:"hour",value:"max"},scale:{preset:"filter_dp",stops:ue},highIsBad:!0},binary_runtime:{id:"binary_runtime",label:"Binary Runtime",range:{days:14},bucket:{interval:"hour",value:"percent_on"},scale:{preset:"binary_runtime",min:0,max:100,unit:"%",stops:ce}},battery:{id:"battery",label:"Battery",range:{days:90},bucket:{interval:"day",value:"min"},scale:{preset:"battery",min:0,max:100,unit:"%",stops:he}},signal_quality:{id:"signal_quality",label:"Signal Quality",range:{days:30},bucket:{interval:"day",value:"min"},scale:{preset:"signal_quality",stops:[{value:0,color:"#c44536"},{value:.5,color:"#f2c14e"},{value:1,color:"#5aa469"}]}}};function me(e){return"string"==typeof e&&Object.hasOwn(de,e)?de[e]:de.auto}function ge(e){return String(e??"").trim().normalize("NFKC").toLowerCase()}function pe(e,t){if("temperature"!==e.id)return e.scale;const i=ge(t?.attributes.unit_of_measurement);if("k"===i)return{...e.scale,stops:le,unit:"K"};const s=String(t?.attributes.device_class??"").toLowerCase();return"°c"===i||"c"===i&&"temperature"===s?{...e.scale,stops:oe}:e.scale}var fe=new Set(["pa","hpa","kpa","mpa","mbar","bar","psi","inhg","mmhg","inh2o"]);function _e(e){if(!e)return"auto";const t=e.entity_id,i=t.split(".")[0]??"",s=String(e.attributes.device_class??"").toLowerCase(),r=ge(e.attributes.unit_of_measurement),n=String(e.attributes.friendly_name??t).toLowerCase();if("binary_sensor"===i)return"binary_runtime";const a=`${n} ${t}`.replaceAll("_"," "),o="k"===r&&!s&&/\btemp(?:erature)?\b/i.test(a)&&!/colou?r/i.test(a);return"temperature"===s||"°f"===r||"°c"===r||o?"temperature":"humidity"===s?"humidity":"signal_strength"===s?"signal_quality":"%"===r?"battery"===s||!s&&n.includes("battery")?"battery":n.includes("life")||n.includes("health")?"percent_health":n.includes("load")||n.includes("utilization")?"percent_utilization":"humidity":"power"===s||"w"===r||"kw"===r?"power":"energy"===s||"wh"===r||"kwh"===r?"energy_delta":"battery"===s?"battery":function(e,t){return"pressure"===e||"atmospheric_pressure"===e||fe.has(t)}(s,r)?n.includes("filter")||n.includes("static")||n.includes("differential")||/\bdp\b/.test(n)?"filter_dp":"auto":!r&&n.includes("filter")&&n.includes("life")?"filter_life":!r&&n.includes("filter")&&n.includes("load")?"filter_load":"sound_pressure"===s||"dbm"!==r&&"lqi"!==r&&"db"!==r?"auto":"signal_quality"}function ve(e,t){const i=e?.replaceAll("_","-")||void 0;try{return t(i)}catch(s){if(!(s instanceof RangeError)||void 0===i)throw s;return t()}}function ye(e,t){return ve(e,e=>new Intl.NumberFormat(e,t))}var be=[{value:0,color:"#3a6ea5"},{value:.5,color:"#6fbf73"},{value:1,color:"#f6c85f"}],we="#999999",xe=new Map,$e=new WeakMap,ke={fill:we,darkText:!1};function Ae(e){for(const i of["min","max"])if(void 0!==e[i]&&!Number.isFinite(e[i]))throw new Error(`scale.${i} must be a finite number.`);if(void 0===e.stops)return e;if(!Array.isArray(e.stops))throw new Error("scale.stops must be an array.");const t=Array.from(e.stops,e=>{if(!e||"object"!=typeof e||Array.isArray(e)||!Number.isFinite(e.value))throw new Error("Each scale.stops entry must have a finite numeric value.");const t=function(e){const t=Ie(e);return t?Oe(t):null}(e.color);if(!t)throw new Error("Each scale.stops color must be #rgb, #rrggbb or rgb(r, g, b).");return{...e,value:e.value,color:t}});return{...e,stops:t}}function Me(e,t){const i=Ae(t),s=Number.isFinite(i.min)&&Number.isFinite(i.max),r=s?null:function(e){if("number"==typeof e){if(!Number.isFinite(e)||e<=0)return null;const t=He(e,0,49);return{low:t,high:100-t}}if(!Array.isArray(e)||2!==e.length)return null;const t=Number(e[0]),i=Number(e[1]);return!Number.isFinite(t)||!Number.isFinite(i)||i<=t?null:{low:He(t,0,100),high:He(i,0,100)}}(i.outlier_clip),n=r?[]:void 0;let a=1/0,o=-1/0,l=1/0,c=-1/0;for(const{value:p}of e)null!==p&&Number.isFinite(p)&&(p<a&&(a=p),p>=o&&(o=p),s||0===p||(p<l&&(l=p),p>c&&(c=p)),n?.push(p));const u=!0===i.ignore_zero||!1!==i.ignore_zero&&0===a&&o>0,{min:h,max:d}=s?Te(i,0,1):function(e,t,i,s,r){if(t===1/0)return Te(e,0,1);if(s&&r){const t=r.sort((e,t)=>e-t),i=Fe(t,s.low),n=Fe(t,s.high);if(n>i)return Te(e,i,n)}return Te(e,t,i)}(i,u?l:a,u?c:o,r,u?n?.filter(e=>0!==e):n),m=function(e,t,i,s){const r=e.every(e=>e.value>=0&&e.value<=1);return e.map(e=>{if(r){const r=s?1-e.value:e.value;return{...e,value:ze(t,i,r)}}if(!s)return De(e),e;const n=e.value-t<i-e.value?i-(e.value-t):t+(i-e.value),a={...e,value:n};return De(a),a}).sort((e,t)=>e.value-t.value)}(i.stops?.length?i.stops:be,h,d,i.invert??!1),g=function(e){return"number"!=typeof e||!Number.isFinite(e)||e<=0?1:He(e,.1,5)}(i.sensitivity);return{min:h,max:d,unit:i.unit,sensitivity:g,stops:m,clippedLow:a<h,clippedHigh:o>d}}function Se(e,t,i){if(null===e||!Number.isFinite(e))return i.fill="#7f7f7f",i.darkText=!1,i;const s=function(e,t){const i=He(.5+(Le(He(e,t.min,t.max),t.min,t.max)-.5)*t.sensitivity,0,1);return ze(t.min,t.max,i)}(e,t),r=t.stops;if(0===r.length)return i.fill=we,i.darkText=!1,i;if(1===r.length){const e=De(r[0]);return i.fill=e.canonical,i.darkText=e.darkText,i}for(let o=0;o<r.length-1;o+=1){const e=r[o],t=r[o+1];if(e&&t&&(s>=e.value&&s<=t.value)){const r=Le(s,e.value,t.value),n=De(e).rgb,a=De(t).rgb;if(!n||!a||!Number.isFinite(r))return i.fill=we,i.darkText=!1,i;const o=Math.round(n.r+(a.r-n.r)*r),l=Math.round(n.g+(a.g-n.g)*r),c=Math.round(n.b+(a.b-n.b)*r);return i.fill=`rgb(${o}, ${l}, ${c})`,i.darkText=(.2126*o+.7152*l+.0722*c)/255>.62,i}}const n=s<(r[0]?.value??t.min)?r[0]:r[r.length-1];if(!n)return i.fill=we,i.darkText=!1,i;const a=De(n);return i.fill=a.canonical,i.darkText=a.darkText,i}function Ee(e,t=18){const i=Math.max(2,t);return Array.from({length:i},(t,s)=>{const r=s/(i-1);return`${function(e,t){return Se(e,t,ke).fill}(ze(e.min,e.max,r),e)} ${100*r}%`}).join(", ")}function Ce(e,t,i){if(null===e||!Number.isFinite(e))return"missing";const s=Math.abs(e),r=s>=100?0:s>=10?1:2,n=s<.5*10**-r?0:e,a=void 0===i?String(r):`${r}:${i}`;let o=xe.get(a);o||(o=ye(i,{maximumFractionDigits:r}),xe.size>=32&&xe.clear(),xe.set(a,o));const l=o.format(n);return t.unit?`${l} ${t.unit}`:l}function Te(e,t,i){const s="number"==typeof e.min,r="number"==typeof e.max,n=s?e.min:t,a=r?e.max:i;return a>n?{min:n,max:a}:r?s?Ne(n,!0):Ne(a,!1):Ne(n,!0)}function Ne(e,t){const i=Math.abs(e)*Number.EPSILON*4,s=i>0&&Number.isFinite(i)?i:1,r=e+s,n=e-s;return t&&Number.isFinite(r)&&r>e?{min:e,max:r}:Number.isFinite(n)&&n<e?{min:n,max:e}:Number.isFinite(r)&&r>e?{min:e,max:r}:{min:e-1,max:e+1}}function Fe(e,t){return 0===e.length?0:e[He(Math.ceil(t/100*e.length)-1,0,e.length-1)]??e[0]??0}function ze(e,t,i){if(0===i)return e;if(1===i)return t;const s=t-e;return Number.isFinite(s)?e+i*s:e*(1-i)+t*i}function Le(e,t,i){if(t===i)return 0;const s=i-t;return Number.isFinite(s)?(e-t)/s:(e/2-t/2)/(i/2-t/2)}function De(e){const t=$e.get(e);if(t&&t.color===e.color)return t;const i=Ie(e.color),s={color:e.color,rgb:i,canonical:i?Oe(i):we,darkText:null!==i&&(.2126*i.r+.7152*i.g+.0722*i.b)/255>.62};return $e.set(e,s),s}function Oe(e){return`#${e.r.toString(16).padStart(2,"0")}${e.g.toString(16).padStart(2,"0")}${e.b.toString(16).padStart(2,"0")}`}function Ie(e){if("string"!=typeof e)return null;if(e.startsWith("#"))return function(e){if("string"!=typeof e||!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(e))return null;const t=e.slice(1),i=3===t.length?t.split("").map(e=>e+e).join(""):t,s=Number.parseInt(i,16);return{r:s>>16,g:s>>8&255,b:255&s}}(e);const t=/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i.exec(e);if(!t)return null;const i=Number(t[1]),s=Number(t[2]),r=Number(t[3]);return i<=255&&s<=255&&r<=255?{r:i,g:s,b:r}:null}function He(e,t,i){return e<t?t:e>i?i:e}var Pe="universal-heatmap-card",Re="Universal Heatmap Card",Ue=["5minute","hour","day","week","month"],qe=["mean","min","max","last","state","sum","delta","change","count","percent_on","duration_on"],Be=0,We=[];function je(e=2){return Ge(Ke(e))}function Ke(e){return"number"==typeof e&&Number.isFinite(e)?Math.min(8,Math.max(1,Math.floor(e))):2}function Ve(e,t){try{e?.(Ge(t))}catch{}}function Ye(){let e;for(;e=We[0];){try{if(e.options.isCancelled?.())throw new DOMException("Heatmap request cancelled.","AbortError")}catch(t){We.shift(),e.reject(t);continue}if(Be>=e.options.maxConcurrent)break;We.shift(),Xe(e)}}function Xe(e){Be+=1,Ve(e.options.onStart,e.options.maxConcurrent),Promise.resolve().then(e.task).then(e.resolve,e.reject).finally(()=>{Be-=1,Ye()})}function Ge(e){return{active:Be,queued:We.length,maxConcurrent:e}}var Je=/^(\d{4})-(\d{2})-(\d{2})$/;function Qe(e,t){return void 0!==t&&e?.states&&Object.hasOwn(e.states,t)?e.states[t]:void 0}function Ze(e,t,i=0){rt(e,"config");for(const u of["range","bucket","data","missing","scale","layout","navigation","axes","tiles","legend","tooltip"])void 0!==e[u]&&rt(e[u],u);ot(e.scale,"scale");const s=function(e,t){if(void 0!==e.entities&&!Array.isArray(e.entities))throw new Error("entities must be an array.");return(e.entities?.length?e.entities:void 0!==e.entity?[{entity:e.entity}]:[]).map((i,s)=>{const r=e.entities?.length?`entities[${s}]`:"entity";"string"!=typeof i&&rt(i,r);const n="string"==typeof i?{entity:i}:i,a=n.entity;if("string"!=typeof a||!/^[a-z0-9_]+\.[a-z0-9_]+$/.test(a))throw new Error(`${r} must be a single domain.object_id entity ID.`);void 0!==n.scale&&(rt(n.scale,`${r}.scale`),ot(n.scale,`${r}.scale`));const o=Qe(t,a),l=n.name??(o&&t?.formatEntityName?t.formatEntityName(o):o?.attributes.friendly_name?String(o.attributes.friendly_name):n.entity),c=function(e,t){if(!e)return e;const i=Ae(e);if(!e.preset)return i;const s=lt(e.preset,t);return{min:void 0,max:void 0,unit:void 0,stops:void 0,...pe(me(s),t),...i,preset:s}}(n.scale,o);return{...n,...c?{scale:c}:{},name:l}})}(e,t);if(0===s.length)throw new Error("Universal Heatmap Card requires entity or entities.");const r=Qe(t,((Number.isInteger(i)&&i>=0?s[i]:void 0)??s[0])?.entity),n=lt(e.scale?.preset,r),a=me(n),o={interval:st("bucket.interval",e.bucket?.interval,Ue)??a.bucket.interval,value:st("bucket.value",e.bucket?.value,qe)??a.bucket.value},l={...a.range,...e.range,start:at("start",e.range?.start),end:at("end",e.range?.end),align:st("range.align",e.range?.align,["rolling","day"])??"day"};nt("range.hours",l.hours),nt("range.days",l.days),ct(l);const c=st("navigation.mode",e.navigation?.mode,["tabs","arrows","dropdown","dots"])??(s.length>8?"dropdown":"tabs");return{title:"string"==typeof e.title&&e.title.trim()?e.title:void 0,debug:st("debug",e.debug,tt)??!1,entities:s,range:l,bucket:o,data:{provider:st("data.provider",e.data?.provider,["history","auto","statistics"])??"auto",prefetch:st("data.prefetch",e.data?.prefetch,tt)??!1,max_cells:nt("data.max_cells",e.data?.max_cells)??5e3,raw_history_hours:nt("data.raw_history_hours",e.data?.raw_history_hours)??24,refresh_interval:et(e.data?.refresh_interval),defer_until_visible:st("data.defer_until_visible",e.data?.defer_until_visible,tt)??!0,max_concurrent_requests:Ke(e.data?.max_concurrent_requests)},missing:{mode:st("missing.mode",e.missing?.mode,["empty","zero","carry_forward"])??"empty"},scale:{...pe(a,r),...Ae(e.scale??{}),preset:n},layout:{mode:st("layout.mode",e.layout?.mode,["auto","calendar","day_hour","compact"])??"auto",bound_to_grid:st("layout.bound_to_grid",e.layout?.bound_to_grid,it)??"auto"},navigation:{mode:c},axes:{show:st("axes.show",e.axes?.show,tt)??!0,x_labels:st("axes.x_labels",e.axes?.x_labels,tt)??!0,y_labels:st("axes.y_labels",e.axes?.y_labels,tt)??!0,show_key:st("axes.show_key",e.axes?.show_key,tt)??!1},tiles:{show_values:st("tiles.show_values",e.tiles?.show_values,tt)??!1,show_value_toggle:st("tiles.show_value_toggle",e.tiles?.show_value_toggle,tt)??!1},legend:{show:st("legend.show",e.legend?.show,tt)??!0},tooltip:{show:st("tooltip.show",e.tooltip?.show,tt)??!0}}}function et(e){return"number"==typeof e&&Number.isFinite(e)?Math.max(0,e):300}var tt=[!0,!1],it=[!0,!1,"auto"];function st(e,t,i){if(void 0===t)return;const s=i.find(e=>e===t);if(void 0===s)throw new Error(`${e} must be one of ${i.join(", ")}.`);return s}function rt(e,t){if("[object Object]"!==Object.prototype.toString.call(e))throw new Error(`${t} must be an object.`)}function nt(e,t){if(void 0!==t){if("number"!=typeof t||!Number.isFinite(t)||t<=0)throw new Error(`${e} must be a finite positive number.`);return t}}function at(e,t){if(void 0===t||"string"==typeof t&&""!==t.trim())return t;if(t instanceof Date&&Number.isFinite(t.getTime()))return t.toISOString();throw new Error(`range.${e} must be a date string or a valid timestamp.`)}function ot(e,t){st(`${t}.ignore_zero`,e?.ignore_zero,it),st(`${t}.invert`,e?.invert,tt)}function lt(e,t){return null==e||"auto"===e?_e(t):e}function ct(e,t=new Date){const i="day"===e.align&&!e.end,s=e.end?ut(e.end):i?function(e){const t=new Date(e);return t.setHours(0,0,0,0),t.setDate(t.getDate()+1),t}(t):t;let r;if(e.start)r=ut(e.start);else if("number"==typeof e.hours)r=i?ht(s,e.hours):new Date(s.getTime()-60*e.hours*60*1e3);else{const t="number"==typeof e.days?e.days:30;r=i?function(e,t){const i=new Date(e),s=Math.trunc(t);return i.setDate(i.getDate()-s),ht(i,24*(t-s))}(s,t):new Date(s.getTime()-24*t*60*60*1e3)}if(Number.isNaN(r.getTime())||Number.isNaN(s.getTime()))throw new Error("Universal Heatmap Card has an invalid range date.");if(r>=s)throw new Error("Universal Heatmap Card range start must be before end.");return{start:r,end:s}}function ut(e){const t=Je.exec(e);if(!t)return new Date(e);const[,i="0",s="1",r="1"]=t,n=Number(i),a=Number(s)-1,o=Number(r),l=new Date(0);return l.setFullYear(n,a,o),l.setHours(0,0,0,0),l.getFullYear()!==n||l.getMonth()!==a||l.getDate()!==o?new Date(NaN):l}function ht(e,t){const i=Math.trunc(t),s=new Date(e);return s.setHours(s.getHours()-i),new Date(s.getTime()-60*(t-i)*60*1e3)}function dt(e,t){const i=(e.end.getTime()-e.start.getTime())/36e5;switch(t){case"5minute":return Math.ceil(12*i);case"hour":return Math.ceil(i);case"day":default:return Math.ceil(i/24);case"week":return Math.ceil(i/168);case"month":return Math.ceil(i/720)}}function mt(e,t){return!Number.isFinite(t)||t<18?0:e<1?2:e<20?1:0}var gt=["mean","min","max","last","state","sum","delta","change","count"];function pt(e){return"last"===e?"state":"sum"===e?"change":["mean","min","max","state","change"].includes(e)?e:null}function ft(e,t,i){if(e>=0&&e<100){const s=new Date(2e3,0,1);return s.setFullYear(e,t,i),s}return new Date(e,t,i)}function _t(e,t){if("hour"===t||"5minute"===t){const i="hour"===t?e.getMinutes():e.getMinutes()%5;return new Date(e.getTime()-6e4*i-1e3*e.getSeconds()-e.getMilliseconds())}const i=e.getFullYear(),s=e.getMonth(),r=e.getDate();switch(t){case"day":return ft(i,s,r);case"week":return ft(i,s,r-(e.getDay()+6)%7);case"month":return ft(i,s,1);default:throw new Error("Unsupported bucket.interval.")}}function vt(e,t){switch(t){case"5minute":return new Date(e.getTime()+3e5);case"hour":return new Date(e.getTime()+36e5);case"day":return ft(e.getFullYear(),e.getMonth(),e.getDate()+1);case"week":return ft(e.getFullYear(),e.getMonth(),e.getDate()+7);case"month":return ft(e.getFullYear(),e.getMonth()+1,1);default:throw new Error("Unsupported bucket.interval.")}}function yt(e,t){return e.map(e=>({...e,value:null,quality:"missing",source:t}))}function bt(e,t,i,s,r=Date.now()){const n=e.length,a=new Uint32Array(n),o=new Float64Array(n),l="delta"===i||"change"===i,c=l||"last"===i||"state"===i?new Float64Array(n).fill(-1/0):void 0,u=l?new Float64Array(n).fill(1/0):void 0,h=l?new Float64Array(n):void 0,d=kt(e),m=l,g=e[0]?.start.getTime();let p;for(const v of t){if("string"!=typeof v.state||""===v.state.trim())continue;const e=Number(v.state);if(!Number.isFinite(e))continue;const t=v.last_changed||v.last_updated;if(!t)continue;const s=$t(t);if(!Number.isFinite(s))continue;const r=d(s);if(r<0){m&&void 0!==g&&s<g&&(!p||s>=p.at)&&(p={at:s,value:e});continue}const n=a[r];a[r]=n+1,c?(s>=c[r]&&(c[r]=s,o[r]=e),u&&h&&s<u[r]&&(u[r]=s,h[r]=e)):"min"===i?o[r]=n?Math.min(o[r],e):e:"max"===i?o[r]=n?Math.max(o[r],e):e:"sum"!==i&&"mean"!==i||(o[r]=o[r]+e)}let f=p?.value;const _=yt(e,"history");return _.forEach((e,t)=>{const s=a[t];if(!s)return;const r=o[t];let n;switch(i){case"count":n=s;break;case"change":case"delta":n=xt(r-(f??h[t])),f=r;break;case"last":case"state":case"min":case"max":n=r;break;case"sum":n=xt(r);break;case"mean":n=xt(r/s);break;default:n=null}e.value=n,e.quality=null===n?"missing":"ok"}),wt(_,s,r)}function wt(e,t,i=Date.now()){if("empty"===t)return e;let s=null;return e.map(e=>null!==e.value?(s=e.value,e):e.start.getTime()>=i?e:"zero"===t?{...e,value:0,quality:"ok"}:"carry_forward"===t&&null!==s?{...e,value:s,quality:"carried"}:e)}function xt(e){return Number.isFinite(e)?e:null}function $t(e){return"number"==typeof e?Math.trunc(e):Date.parse(e)}function kt(e){const t=new Float64Array(e.length),i=new Float64Array(e.length);e.forEach((e,s)=>{t[s]=e.start.getTime(),i[s]=e.end.getTime()});let s=0;return e=>{if(!Number.isFinite(e))return-1;if(e>=t[s]&&e<i[s])return s;const r=s+1;if(e>=t[r]&&e<i[r])return s=r,r;let n=0,a=t.length-1;for(;n<=a;){const r=Math.floor((n+a)/2);if(e<t[r])a=r-1;else{if(!(e>=i[r]))return s=r,r;n=r+1}}return-1}}var At=class extends Error{};async function Mt(e,t,i){const s=Date.now(),r=new Date(s),n=t.data.max_cells,a=ct(t.range,r),o=dt(a,t.bucket.interval)>n?null:function(e,t,i=1/0){const s=[];let r=_t(e.start,t);for(;r<e.end;){const n=vt(r,t);if(!Number.isFinite(n.getTime())||n.getTime()<=r.getTime())throw new Error("Bucket windows must advance to a later date.");if(n>e.start){if(s.length+1>i)return null;let a=r;if(0===s.length&&"hour"===t&&r.getTimezoneOffset()>e.start.getTimezoneOffset()){const t=new Date(r.getTime()+6e4*(r.getTimezoneOffset()-e.start.getTimezoneOffset()));t.getTime()<=e.start.getTime()&&t.getTime()<n.getTime()&&(a=t)}s.push({start:a,end:n})}r=n}return s}(a,t.bucket.interval,n);if(null===o)return{source:"current",buckets:[],warning:`This heatmap exceeds data.max_cells (${n}). Reduce the range or raise the cell limit.`};const l=t.data.provider,c=null!==pt(t.bucket.value);let u;if(("auto"===l||"statistics"===l)&&c)try{const r=await async function(e,t,i,s,r){const n=pt(t.bucket.value);if(!n)return yt(s,"statistics");const a=await e.callWS({type:"recorder/statistics_during_period",start_time:(s[0]?.start??r.start).toISOString(),end_time:r.end.toISOString(),statistic_ids:[i.entity],period:t.bucket.interval,types:[n]});if(!a||"object"!=typeof a||Array.isArray(a))throw new At("Invalid statistics response.");const o=Object.hasOwn(a,i.entity)?a[i.entity]:[];if(!Array.isArray(o))throw new At("Invalid statistics response.");return function(e,t,i,s,r=Date.now()){const n=pt(i),a=yt(e,"statistics");if(!n)return wt(a,s,r);const o=kt(e);for(const l of t){if(null==l.start||""===l.start)continue;const e=l[n];if("number"!=typeof e||!Number.isFinite(e))continue;const t=a[o($t(l.start))];t&&(t.value=e,t.quality="ok")}return wt(a,s,r)}(s,o,t.bucket.value,"empty")}(e,t,i,o,a);if(r.some(e=>null!==e.value)||"statistics"===l)return{source:"statistics",buckets:wt(r,t.missing.mode,s)};u=`No ${t.bucket.value} statistics were available for ${i.entity}.`}catch(h){const e=h instanceof At?h.message:"Statistics query failed.";if("statistics"===l)return{source:"statistics",buckets:yt(o,"statistics"),warning:e};u=e}if(("auto"===l||"history"===l)&&gt.includes(t.bucket.value)){const r=await async function(e,t,i,s,r,n){const a=(r.end.getTime()-r.start.getTime())/36e5;if(!e.callApi)return{source:"history",buckets:yt(s,"history"),warning:"This Home Assistant object does not expose callApi for history fallback."};if(a>t.data.raw_history_hours)return{source:"history",buckets:yt(s,"history"),warning:`This window spans ${a} elapsed hours, over data.raw_history_hours (${t.data.raw_history_hours}). Use recorder statistics, reduce the range, or explicitly raise the cap.`};try{const a=new URLSearchParams({end_time:r.end.toISOString(),filter_entity_id:i.entity}),o=await e.callApi("GET",`history/period/${r.start.toISOString()}?${a.toString()}&minimal_response&no_attributes`);if(!Array.isArray(o)||!o.every(Array.isArray))return{source:"history",buckets:yt(s,"history"),warning:"Invalid history response."};return{source:"history",buckets:bt(s,o.flat(),t.bucket.value,t.missing.mode,n)}}catch{return{source:"history",buckets:yt(s,"history"),warning:"History fallback failed."}}}(e,t,i,o,a,s);return u?{...r,warning:r.warning?`${u} ${r.warning}`:`${u} Showing raw history instead.`}:r}return{source:"current",buckets:yt(o,"current"),warning:"No supported data provider is available for this bucket value yet."}}function St(){return globalThis.performance?.now?.()??Date.now()}function Et(e){return Math.round(10*e)/10}function Ct(e,t,i){e&&(i?console.debug(`[Universal Heatmap Card] ${t}`,"function"==typeof i?i():i):console.debug(`[Universal Heatmap Card] ${t}`))}var Tt={title:"Title",entities:"Entities",debug:"Debug logging",hours:"Hours",days:"Days",refresh_interval:"Refresh interval",defer_until_visible:"Load when visible",max_concurrent_requests:"Concurrent recorder requests",max_cells:"Maximum cells",interval:"Interval",value:"Value",provider:"Provider",preset:"Scale preset",min:"Minimum value",max:"Maximum value",unit:"Display unit",sensitivity:"Scale tuning",outlier_clip:"Outlier clip",show_values:"Show values in cells",show_value_toggle:"Show value toggle on card",align:"Alignment"},Nt={entities:"Choose one or more numeric sensor entities. Existing YAML names and per-entity options are preserved for unchanged entities.",debug:"Writes cache and timing details to the browser console. Leave off unless diagnosing.",title:"Optional card title. Leave blank to use the active entity name.",hours:"Optional rolling or fixed-hour window. Usually leave empty when using days.",days:"Number of days to show. Hourly fixed-day heatmaps use full local days.",align:"Fixed days align to local midnight and render stable 00:00-23:59 columns. Rolling ends at the current time.",interval:"Bucket width for the heatmap cells.",value:"Recorder statistic or history value to aggregate into each bucket.",provider:"Auto prefers recorder statistics and falls back to capped raw history when needed.",preset:"Unit-aware color and bucket defaults. Auto infers from device class, unit, and entity name.",min:"Optional fixed lower scale bound. Leave empty to auto-range from observed bucket values.",max:"Optional fixed upper scale bound. Leave empty to auto-range from observed bucket values.",unit:"Optional label suffix for summary and legend values.",show_values:"Draw compact bucket values inside each tile. Off by default; works best when the card has enough width for larger cells.",show_value_toggle:"Adds a compact 123 button beside the current value chip so values can be toggled without opening edit mode.",refresh_interval:"Minimum seconds between recorder refreshes during Home Assistant updates. Set to 0 to reuse cached series without a timed refresh.",defer_until_visible:"Keeps off-screen cards from asking recorder for history until they scroll near the viewport.",max_concurrent_requests:"Shared browser-side limit for recorder/history requests from this card type. Default is 2.",max_cells:"Maximum number of heatmap cells to load for the selected range.",sensitivity:"Higher values exaggerate close differences; lower values soften peaky data.",outlier_clip:"Percentile trim for auto-range scaling. Leave empty for full observed range."};function Ft(e){return zt(e).map(e=>"string"==typeof e?e:e.entity).filter(e=>"string"==typeof e&&e.length>0)}function zt(e){return e.entities?.length?e.entities:e.entity?[e.entity]:[]}function Lt(e,t){const i=new Map;for(const s of zt(e)){const e="string"==typeof s?s:s.entity,t=i.get(e)??[];t.push(s),i.set(e,t)}return t.map(e=>structuredClone(i.get(e)?.shift()??e))}var Dt=864e5,Ot=36e5;function It(e,t={},i=new Date){return a=Ht(e,t,i),s=!Number.isFinite(a)||a<=0?4:Math.ceil((a+8)/64),r=4,n=12,Math.max(r,Math.min(n,s));var s,r,n,a}function Ht(e,t={},i=new Date){const s=t.emptyGrid?0:function(e,t=560,i=new Date){const s=ct(e.range,i);if(dt(s,e.bucket.interval)>e.data.max_cells)return 0;const{rows:r,cols:n}=function(e,t){const i=Xt(t,1);switch(t){case"hour":return{rows:Wt(e),cols:i};case"day":return{rows:qt(e),cols:i};case"month":return{rows:Bt(e),cols:i};case"week":{const i=qt(e),s=Xt(t,i);return{rows:Math.ceil(i/s),cols:s}}case"5minute":{const s=3e5,r=(e.start.getTime()-_t(e.start,t).getTime())%s,n=Math.ceil((e.end.getTime()-e.start.getTime()+r)/s);return{rows:Math.ceil(n/i),cols:i}}default:{const i=Math.max(1,dt(e,t)),s=Xt(t,i);return{rows:Math.ceil(i/s),cols:s}}}}(s,e.bucket.interval),{cell:a,gap:o}=Ut({width:t,cols:n,interval:e.bucket.interval,labelWidth:e.axes.show&&e.axes.y_labels?Yt(e.bucket.interval):0,reserveValues:e.tiles.show_values||e.tiles.show_value_toggle});return(e.axes.show&&e.axes.x_labels?18:0)+r*a+Math.max(0,r-1)*o}(e,560,i);return Pt(e,t)+s}function Pt(e,t={}){let i=58;return i+=16,e.entities.length>1&&(i+=function(e){switch(e.navigation.mode){case"dots":return 24;case"tabs":{const t=Math.max(1,Math.ceil(e.entities.length/3));return 32*t+8*Math.max(0,t-1)+10}default:return 42}}(e)),(t.loading||t.warning||t.error)&&(i+=33),t.emptyGrid||(e.axes.show_key&&(i+=24),i+=25,e.legend.show&&(i+=25)),i}function Rt(e){return Math.max(48,Gt(e))}function Ut(e){const{interval:t}=e,i=Gt(e.cols),s=Number.isFinite(e.labelWidth)?Math.max(0,e.labelWidth):0,r=Rt(e.width),n=Math.floor(Math.max(0,r-s)/i),a=Math.min(function(e){return"5minute"===e?2:3}(t),Math.floor(n/3),Math.floor(Math.max(0,r-i)/Math.max(1,i-1))),o=Math.max(0,i-1)*a,l=Math.min(s,Math.max(0,r-i-o)),c=e.reserveValues?28:22;return{width:r,cell:Math.max(1,Math.min(c,Math.floor((r-l-o)/i))),gap:a,labelWidth:l}}function qt(e){if(!(e.start<e.end))return 1;const t=Kt(e.start),i=Kt(new Date(e.end.getTime()-1)),s=Vt(t),r=Vt(i);return Math.max(1,Math.floor((r-s)/(7*Dt))+1)}function Bt(e){if(!(e.start<e.end))return 1;const t=e.start.getFullYear(),i=new Date(e.end.getTime()-1).getFullYear();return Math.max(1,i-t+1)}function Wt(e){const t=e.start,i=new Date(e.end.getTime()-1),s=Kt(t),r=Kt(i),n=Math.max(1,Math.floor((r-s)/Dt)+1);if(Math.ceil((e.end.getTime()-e.start.getTime())/Ot)+1>5e4)return n;const a=e.start.getTime(),o=e.end.getTime(),l=new Date(a);l.setMilliseconds(0),l.setSeconds(0),l.setMinutes(0);let c=l.getTime();for(;c<o&&c+Ot<=a;)c+=Ot;if(c>=o)return 1;l.setTime(c);let u=Kt(l),h=l.getTimezoneOffset(),d=1;const m=756e5;for(;c+m<o;){const e=c+m;l.setTime(e);const t=Kt(l),i=l.getTimezoneOffset(),s=t-u;if(i!==h||0!==s&&s!==Dt){for(let t=c+Ot;t<=e;t+=Ot){l.setTime(t);const e=Kt(l);e!==u&&(d+=1,u=e)}c=e,h=i}else s===Dt&&(d+=1),c=e,u=t}for(let g=c+Ot;g<o;g+=Ot){l.setTime(g);const e=Kt(l);e!==u&&(d+=1,u=e)}return d}function jt(e){return 512*e.getFullYear()+32*e.getMonth()+e.getDate()}function Kt(e){const t=e.getFullYear();if(t>=100)return Date.UTC(t,e.getMonth(),e.getDate());const i=new Date(0);return i.setUTCFullYear(t,e.getMonth(),e.getDate()),i.setUTCHours(0,0,0,0),i.getTime()}function Vt(e){return e-(new Date(e).getUTCDay()+6)%7*Dt}function Yt(e){return"5minute"===e?120:58}function Xt(e,t){return"hour"===e?24:"5minute"===e?48:"day"===e?7:"month"===e?12:!Number.isFinite(t)||t<=0?1:Math.min(12,Math.ceil(Math.sqrt(1.8*t)))}function Gt(e){return Number.isFinite(e)?Math.max(1,Math.floor(e)):1}var Jt={day:{month:"short",day:"numeric",calendar:"gregory"},hour:{month:"short",day:"numeric",hour:"numeric",calendar:"gregory"},hourOnly:{hour:"numeric"},minute:{month:"short",day:"numeric",hour:"numeric",minute:"2-digit",calendar:"gregory"},monthYear:{month:"short",year:"numeric",calendar:"gregory"},year:{year:"2-digit",calendar:"gregory"},weekday:{weekday:"short"},month:{month:"short",calendar:"gregory"}},Qt=new Map;function Zt(e,t){const i=void 0===e?t:`${t}:${e}`;let s=Qt.get(i);return s||(s=function(e,t){return ve(e,e=>new Intl.DateTimeFormat(e,t))}(e,Jt[t]),Qt.size>=32&&Qt.clear(),Qt.set(i,s)),s}function ei(e){switch(e){case"5minute":return{x:"elapsed time within each 4-hour row",y:"local date and row start time"};case"hour":return{x:"time of day",y:"date"};case"day":return{x:"day of week",y:"week row"};case"week":return{x:"week",y:"period row"};case"month":return{x:"month",y:"period row"};default:return{x:"bucket",y:"row"}}}function ti(e){if(0===e)return"0h";const t=e%60;return`+${Math.floor(e/60)}h${0===t?"":`${t}m`}`}var ii=`${Pe}-editor`,si=class extends Error{constructor(){super("Stale heatmap load skipped.")}},ri=class extends ae{constructor(...e){super(...e),this._activeIndex=0,this._buckets=[],this._loading=!1,this._cache=new Map,this._warningBackoff=new Map,this._debug=!1,this._disconnected=!1,this._deferredLoadPending=!1,this._visibleForLoad=void 0===globalThis.IntersectionObserver,this._loadSeq=0,this._drawPendingForWidth=!1,this._cellFormatCache=new Map}static{this.properties={hass:{attribute:!1,noAccessor:!0},_activeIndex:{state:!0},_buckets:{state:!0},_error:{state:!0},_loading:{state:!0},_config:{state:!0,hasChanged:()=>!0},_tileValuesOverride:{state:!0},_tooltip:{state:!0},_warning:{state:!0}}}get hass(){return this._hass}set hass(e){const t=this._hass;if(this._hass=e,t===e)return;const i=this._normalized,s=this._displayedSeriesKey?this._cache.get(this._displayedSeriesKey):void 0,r=this._displayedSeriesKey?this._warningBackoff.get(this._displayedSeriesKey):void 0,n=void 0!==s&&this._isCacheFresh(s,i?.data.refresh_interval??0)||void 0!==r&&Date.now()<r.retryAfter;i&&t&&e&&t.locale===e.locale&&t.formatEntityState===e.formatEntityState&&t.formatEntityName===e.formatEntityName&&!i.entities.some(({entity:i})=>Qe(t,i)!==Qe(e,i))&&(this._inFlightKey||n||this._deferredLoadPending||this._disconnected)||this.requestUpdate("hass",t)}setConfig(e){let t=Ze(e,this.hass,this._activeIndex);const i=this._normalized?.entities[this._activeIndex]?.entity,s=this._resolveActiveIndex(t,i);s!==this._activeIndex&&(t=Ze(e,this.hass,s)),this._config=e,this._normalized=t,this._activeIndex=s,this._debug=function(e){if(!0===e?.debug)return!0;if(!1===e?.debug||"undefined"==typeof window)return!1;try{const e=window.localStorage?.getItem("universal-heatmap-card:debug");return"1"===e||"true"===e}catch{return!1}}(e),this._warningBackoff.clear(),this._tileValuesOverride=void 0,this._tooltip=void 0,Ct(this._debug,"config applied",()=>({entityCount:t.entities.length,bucket:t.bucket,range:t.range,boundToGrid:t.layout.bound_to_grid,refreshInterval:t.data.refresh_interval,deferUntilVisible:t.data.defer_until_visible,maxConcurrentRequests:t.data.max_concurrent_requests})),this.hass?this._requestActiveSeriesLoad():this._inFlightKey&&(this._loadSeq+=1,this._inFlightKey=void 0,this._loading=!1)}getCardSize(){return this._estimatedMasonryRows()}getGridOptions(){const e=this._config?.grid_options?.rows,t=this._config?.grid_options?.columns,i="number"==typeof e&&Number.isFinite(e)?Math.max(1,Math.floor(e)):this._estimatedGridRows(),s="number"==typeof t&&Number.isFinite(t)?Math.max(1,Math.floor(t)):12,r=this._config?.grid_options?.min_rows,n=this._config?.grid_options?.min_columns;return{rows:i,columns:s,min_rows:"number"==typeof r&&Number.isFinite(r)?Math.max(1,Math.min(Math.floor(r),i)):Math.min(4,i),min_columns:"number"==typeof n&&Number.isFinite(n)?Math.max(1,Math.min(Math.floor(n),s)):Math.min(6,s)}}connectedCallback(){super.connectedCallback(),this._disconnected=!1,this._setupVisibilityObserver(),this._setupResizeObserver(),this._requestActiveSeriesLoad()}disconnectedCallback(){this._disconnected=!0,this._loadSeq+=1,this._inFlightKey=void 0,this._loading=!1,this._deferredLoadPending=!1,this._visibleForLoad=!1,this._visibilityObserver?.disconnect(),this._visibilityObserver=void 0,this._resizeObserver?.disconnect(),this._resizeObserver=void 0,super.disconnectedCallback()}static getStubConfig(){return{entity:"sensor.example_temperature",range:{days:30},bucket:{interval:"day",value:"mean"},scale:{preset:"temperature"}}}static getConfigElement(){return document.createElement(ii)}willUpdate(e){this._config&&(e.has("hass")||e.has("_activeIndex"))&&(this._normalized=Ze(this._config,this.hass,this._activeIndex),this._requestActiveSeriesLoad())}updated(e){(e.has("_config")||e.has("_buckets")||e.has("_loading")||e.has("_tileValuesOverride")||e.has("_warning")||e.has("hass")&&void 0!==this._lastDrawnLocale&&this._lastDrawnLocale!==(this.hass?.locale?.language??""))&&this.updateComplete.then(()=>this._drawHeatmap())}render(){if(!this._normalized)return B`<ha-card><div class="empty">Configure ${Re}</div></ha-card>`;const e=this._normalized.entities[this._activeIndex],t=Qe(this.hass,e?.entity),i=this._normalized.title??e?.name??"Universal Heatmap Card",s=this._shouldBoundToGrid()?"grid-bound":"",r=this._hasEmptyWarning();return B`
      <ha-card class=${s}>
        <div class="header">
          <div>
            <div class="title">${i}</div>
            ${e?B`<div class="subtitle">${e.entity}</div>`:j}
          </div>
          <div class="header-actions">
            ${this._normalized.tiles.show_value_toggle?B`
                  <button
                    type="button"
                    class=${"tile-value-toggle "+(this._showTileValues()?"active":"")}
                    title="Toggle cell values"
                    aria-label="Toggle cell values"
                    aria-pressed=${this._showTileValues()?"true":"false"}
                    @click=${this._toggleTileValues}
                  >
                    123
                  </button>
                `:j}
            ${t?B`<div class="state-chip">${this._formatEntityState(t)}</div>`:j}
          </div>
        </div>

        ${this._renderNavigation()}

        <div class="body">
          ${this._loading?B`<div class="status" role="status">Loading heatmap...</div>`:j}
          ${this._error?B`<div class="status error" role="alert" title=${this._error}>${this._error}</div>`:j}
          ${this._warning?B`<div class="status warning" ?data-empty-grid=${r} role="status" title=${this._warning}>${this._warning}</div>`:j}
          ${!r&&this._normalized.axes.show_key?this._renderAxisKey():j}
          <div class="canvas-wrap" ?hidden=${r}>
            <div class="canvas-clip">
              <canvas
                role="img"
                tabindex="0"
                aria-label=${this._heatmapDescription(i)}
                @mousemove=${this._handleCanvasMove}
                @mouseleave=${this._clearTooltip}
                @keydown=${this._handleCanvasKeyDown}
                @click=${this._handleCanvasClick}
              ></canvas>
            </div>
            ${this._tooltip&&this._normalized.tooltip.show?B`<div
                  class="tooltip"
                  style=${`left:${this._tooltip.x}px;top:${this._tooltip.y}px`}
                >
                  ${this._tooltip.label}
                </div>`:j}
          </div>
          ${this._renderSummary()}
          ${this._normalized.legend.show&&this._scale?this._renderLegend():j}
        </div>
      </ha-card>
    `}_renderNavigation(){const e=this._normalized;if(!e||e.entities.length<=1)return j;if("dropdown"===e.navigation.mode)return B`
        <div class="nav">
          <select aria-label="Select entity" .value=${String(this._activeIndex)} @change=${this._handleSelectChange}>
            ${e.entities.map((e,t)=>B`
                <option value=${t} ?selected=${t===this._activeIndex}>
                  ${e.name}
                </option>
              `)}
          </select>
        </div>
      `;if("arrows"===e.navigation.mode){const t=e.entities[this._activeIndex];return B`
        <div class="nav arrows">
          <button type="button" @click=${this._previousEntity} aria-label="Previous entity">
            ‹
          </button>
          <span>${t?.name}</span>
          <button type="button" @click=${this._nextEntity} aria-label="Next entity">›</button>
        </div>
      `}return"dots"===e.navigation.mode?B`
        <div class="nav dots">
          ${e.entities.map((e,t)=>B`
              <button
                type="button"
                class=${t===this._activeIndex?"active":""}
                title=${e.name}
                aria-label=${e.name}
                aria-pressed=${t===this._activeIndex?"true":"false"}
                @click=${()=>this._setActiveIndex(t)}
              ></button>
            `)}
        </div>
      `:B`
      <div class="nav tabs">
        ${e.entities.map((e,t)=>B`
            <button
              type="button"
              class=${t===this._activeIndex?"active":""}
              title=${e.name}
              aria-pressed=${t===this._activeIndex?"true":"false"}
              @click=${()=>this._setActiveIndex(t)}
            >
              ${e.name}
            </button>
          `)}
      </div>
    `}_estimatedGridRows(){const e=this._normalized;return e?It(e,this._layoutState(),new Date):6}_estimatedMasonryRows(){const e=this._normalized;return e?function(e,t={},i=new Date){return Math.max(1,Math.ceil(Ht(e,t,i)/50))}(e,this._layoutState(),new Date):6}_hasEmptyWarning(){return Boolean(this._warning)&&0===this._buckets.length}_layoutState(){return{loading:this._loading,warning:Boolean(this._warning),emptyGrid:this._hasEmptyWarning(),error:Boolean(this._error)}}_renderSummary(){if(!this._scale||0===this._buckets.length)return j;const e=this._buckets,t=this._scale,i=this.hass?.locale?.language,s=this._summary;if(s&&s.buckets===e&&s.scale===t&&s.locale===i)return s.template;let r=1/0,n=-1/0,a=null;for(const{value:l}of e)null!==l&&(a=l,Number.isFinite(l)&&(r=Math.min(r,l),n=Math.max(n,l)));const o=r===1/0?B`<div class="summary">No bucket data loaded.</div>`:B`
      <div class="summary" aria-live="polite">
        <span>Low ${Ce(r,t,i)}</span>
        <span>High ${Ce(n,t,i)}</span>
        <span>Latest ${Ce(a,t,i)}</span>
      </div>
    `;return this._summary={buckets:e,scale:t,locale:i,template:o},o}_renderAxisKey(){return this._normalized?B`
      <div class="axis-key" aria-label="Heatmap encoding">
        <span><b>X</b> ${this._xAxisLabel()}</span>
        <span><b>Y</b> ${this._yAxisLabel()}</span>
        <span><b>Color</b> ${this._colorAxisLabel()}</span>
      </div>
    `:j}_renderLegend(){if(!this._scale)return j;this._legend?.scale!==this._scale&&(this._legend={scale:this._scale,gradient:Ee(this._scale)});const e=`${this._scale.clippedLow?"≤ ":""}${Ce(this._scale.min,this._scale,this.hass?.locale?.language)}`,t=`${this._scale.clippedHigh?"≥ ":""}${Ce(this._scale.max,this._scale,this.hass?.locale?.language)}`;return B`
      <div class="legend">
        <span>${e}</span>
        <div
          class="legend-bar"
          style=${`background: linear-gradient(90deg, ${this._legend.gradient});`}
        ></div>
        <span>${t}</span>
      </div>
    `}async _loadActiveSeries(){const e=this._normalized,t=this.hass,i=e?.entities[this._activeIndex];if(!e||!t||!i)return;const s=this._seriesCacheKey(e,i);this._displayedSeriesKey!==s&&this._clearDisplayedSeries();const r=this._cache.get(s);if(r&&this._isCacheFresh(r,e.data.refresh_interval))return this._cache.delete(s),this._cache.set(s,r),this._loadSeq+=1,this._inFlightKey=void 0,Ct(this._debug,"cache hit",()=>({entity:i.entity,source:r.result.source,buckets:r.result.buckets.length,ageMs:Date.now()-r.loadedAt})),this._buckets=r.result.buckets,this._scale=r.scale,this._displayedSeriesKey=s,this._warning=r.result.warning,this._error=void 0,void(this._loading=!1);const n=this._warningBackoff.get(s);if(n){if(Date.now()<n.retryAfter)return this._warningBackoff.delete(s),this._warningBackoff.set(s,n),this._loadSeq+=1,this._inFlightKey=void 0,this._buckets=n.result.buckets,this._scale=n.scale,this._displayedSeriesKey=s,this._warning=n.result.warning,this._error=void 0,void(this._loading=!1);this._warningBackoff.delete(s)}if(this._inFlightKey===s)return void Ct(this._debug,"load already in flight",()=>({entity:i.entity,queue:je(e.data.max_concurrent_requests)}));r&&Ct(this._debug,"cache stale",()=>({entity:i.entity,ageMs:Date.now()-r.loadedAt,refreshInterval:e.data.refresh_interval}));const a=++this._loadSeq;this._inFlightKey=s,this._loading=!0,this._error=void 0,this._warning=void 0;const o=this._debug?St():0,l=this._debug?St():0;Ct(this._debug,"load start",()=>({entity:i.entity,provider:e.data.provider,range:e.range,bucket:e.bucket}));try{const r=await function(e,t={}){const i={...t,maxConcurrent:Ke(t.maxConcurrent)};return new Promise((t,s)=>{We.push({task:e,resolve:t,reject:s,options:i}),Ve(i.onQueued,i.maxConcurrent),Ye()})}(async()=>{if(a!==this._loadSeq)throw new si;return Mt(t,e,i)},{maxConcurrent:e.data.max_concurrent_requests,isCancelled:()=>a!==this._loadSeq,onQueued:this._debug?e=>Ct(this._debug,"request queued",()=>({entity:i.entity,...e})):void 0,onStart:this._debug?e=>Ct(this._debug,"request start",()=>({entity:i.entity,...e})):void 0});if(a!==this._loadSeq)return;const n=this._debug?Et(St()-l):0,c=this._debug?St():0,u=r.buckets.length?Me(r.buckets,{...e.scale,...i.scale}):void 0,h=this._debug?Et(St()-c):0,d=r.buckets.some(e=>null!==e.value);if(!Boolean(r.warning)||d||this._isStaticConfigWarning(r))this._warningBackoff.delete(s),this._cache.delete(s),this._cache.set(s,{result:r,scale:u,loadedAt:Date.now()}),this._cache.size>64&&this._cache.delete(this._cache.keys().next().value);else{const t=Date.now(),i=1e3*e.data.refresh_interval,n=i>0?Math.min(i,6e4):6e4;this._warningBackoff.delete(s),this._warningBackoff.set(s,{result:r,scale:u,loadedAt:t,retryAfter:t+n}),this._warningBackoff.size>64&&this._warningBackoff.delete(this._warningBackoff.keys().next().value)}this._buckets=r.buckets,this._scale=u,this._displayedSeriesKey=s,this._warning=r.warning,Ct(this._debug,"load complete",()=>({entity:i.entity,source:r.source,buckets:r.buckets.length,fetchMs:n,scaleMs:h,totalMs:Et(St()-o),scaleMin:u?.min,scaleMax:u?.max,warning:r.warning}))}catch(c){if(c instanceof si)return void Ct(this._debug,"stale queued load skipped",()=>({entity:i.entity}));if(a!==this._loadSeq)return;this._error=c instanceof Error?c.message:"Could not load heatmap data.",this._clearDisplayedSeries(),Ct(this._debug,"load failed",()=>({entity:i.entity,totalMs:Et(St()-o),error:this._error}))}finally{a===this._loadSeq&&(this._inFlightKey=void 0,this._loading=!1)}}_clearDisplayedSeries(){this._buckets=[],this._scale=void 0,this._summary=void 0,this._legend=void 0,this._displayedSeriesKey=void 0,this._tooltip=void 0,this._renderLayout=void 0,this._placement=void 0,this._placementKey=void 0,this._drawHeatmap()}_requestActiveSeriesLoad(){if(!this._disconnected&&this._normalized&&this.hass){if(this._shouldDeferLoad()){const e=this._normalized,t=e.entities[this._activeIndex];if(t){const e=this._seriesCacheKey(this._normalized,t);this._inFlightKey&&this._inFlightKey!==e&&(this._loadSeq+=1,this._inFlightKey=void 0,this._loading=!1),this._displayedSeriesKey!==e&&(this._clearDisplayedSeries(),this._error=void 0,this._warning=void 0)}return this._deferredLoadPending=!0,void Ct(this._debug,"load deferred until visible",()=>({queue:je(e.data.max_concurrent_requests)}))}this._deferredLoadPending=!1,this._loadActiveSeries()}}_shouldDeferLoad(){return!!this._normalized?.data.defer_until_visible&&(void 0!==globalThis.IntersectionObserver&&!this._visibleForLoad)}_setupVisibilityObserver(){this._visibilityObserver?.disconnect(),void 0!==globalThis.IntersectionObserver?(this._visibilityObserver=new IntersectionObserver((e,t)=>{if(t!==this._visibilityObserver)return;const i=e.some(e=>e.isIntersecting||e.intersectionRatio>0);i!==this._visibleForLoad&&(this._visibleForLoad=i,i&&this._deferredLoadPending&&this._requestActiveSeriesLoad())},{rootMargin:"320px 0px"}),this._visibilityObserver.observe(this)):this._visibleForLoad=!0}_setupResizeObserver(){this._resizeObserver?.disconnect(),void 0!==globalThis.ResizeObserver&&(this._resizeObserver=new ResizeObserver(()=>{const e=this.renderRoot?.querySelector(".canvas-wrap");if(!e||e.clientWidth<=0)return;const t=Rt(e.clientWidth);(this._drawPendingForWidth||this._renderLayout&&t!==this._renderLayout.width)&&this._drawHeatmap()}),this._resizeObserver.observe(this))}_seriesCacheKey(e,t){return JSON.stringify({entity:t.entity,range:e.range,bucket:e.bucket,data:{provider:e.data.provider,max_cells:e.data.max_cells,raw_history_hours:e.data.raw_history_hours},missing:e.missing.mode,scale:{...e.scale,...t.scale}})}_isCacheFresh(e,t){return t<=0||Date.now()-e.loadedAt<1e3*t}_isStaticConfigWarning(e){return!!e.warning&&("current"===e.source||e.warning.includes("data.raw_history_hours")||e.warning.includes("does not expose callApi"))}_drawHeatmap(){const e=this.renderRoot?.querySelector("canvas");if(!e)return;const t=e.getContext("2d");if(!t)return;if(!this._scale)return this._drawPendingForWidth=!1,this._renderLayout=void 0,this._placement=void 0,this._placementKey=void 0,this._tooltip=void 0,t.setTransform(1,0,0,1,0,0),void t.clearRect(0,0,e.width,e.height);const i=this._debug?St():0,s=e.parentElement?.clientWidth??320;if(s<=0)return void(this._drawPendingForWidth=!0);this._drawPendingForWidth=!1;const r=this._normalized?.axes.show?this._readAxisColors():void 0,n=Rt(s),a=this._boundedCanvasHeight(),o=this._calculateLayout(n,a),{canvasWidth:l,height:c}=o,u=window.devicePixelRatio,h=Math.min(Number.isFinite(u)&&u>0?u:1,16384/Math.max(l,c),Math.sqrt(16777216/(l*c))),d=Math.max(1,Math.floor(l*h)),m=Math.max(1,Math.floor(c*h));e.height>m&&(e.height=m),e.width!==d&&(e.width=d),e.height!==m&&(e.height=m),e.style.height=`${c}px`,e.style.width=`${l}px`,t.setTransform(d/l,0,0,m/c,0,0),t.clearRect(0,0,l,c),this._drawAxes(t,o,r);const g=this._showTileValues()?(p=o.cell,!Number.isFinite(p)||p<9?0:p<14?Math.max(6,Math.min(8,Math.floor(.72*p))):Math.max(9,Math.min(13,Math.floor(.48*p)))):0;var p;let f,_;if(g>0){t.font=`600 ${g}px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`,t.textAlign="center",t.textBaseline="middle",t.lineJoin="round",t.lineWidth=Math.max(1.5,g/4);const e=mt(Math.abs(this._scale.max-this._scale.min),o.cell);f=this._cellNumberFormat(`fixed:${e}`,{maximumFractionDigits:e,minimumFractionDigits:e}),o.cell<24&&(_=this._cellNumberFormat("compact:1",{compactDisplay:"short",maximumFractionDigits:1,notation:"compact"}))}const v={fill:"",darkText:!1};let y="";for(const b of this._placement?.cells??[]){const e=this._buckets[b.index];if(!e)continue;const i=o.cell/b.slots,s=o.gridX+b.col*(o.cell+o.gap)+b.slot*i,r=o.gridY+b.row*(o.cell+o.gap);Se(e.value,this._scale,v);const n=v.fill,a=!Number.isFinite(e.value);if(a&&(t.globalAlpha=.22),y!==n&&(t.fillStyle=n,y=n),t.fillRect(s,r,i,o.cell),a&&(t.globalAlpha=1),"carried"===e.quality){const e="rgba(255, 255, 255, 0.34)";y!==e&&(t.fillStyle=e,y=e);const n=Math.min(3,o.cell);t.fillRect(s,r+o.cell-n,i,n)}g>0&&null!==e.value&&(y=this._drawCellValue(t,e.value,o,s,r,v.darkText,i,1===b.slots?f:void 0,1===b.slots?_:void 0,y))}this._renderLayout=o,this._lastDrawnLocale=this.hass?.locale?.language??"",Ct(this._debug,"draw complete",()=>({buckets:this._buckets.length,cols:o.cols,rows:o.rows,cell:o.cell,width:o.width,height:o.height,maxCanvasHeight:a,ms:Et(St()-i)}))}_calculateLayout(e,t){const i=this._normalized?.bucket.interval??"day",s=this._buckets,r=Xt(i,Math.max(1,s.length)),n=s[0]?.start,a=s[s.length-1]?.start,o=this._placementKey;let l=this._placement;l&&o&&o.buckets===s&&o.length===s.length&&o.firstStart===n&&o.lastStart===a&&o.interval===i&&o.cols===r||(l=function(e,t,i=Xt(t,Math.max(1,e.length))){const s=Gt(i);if("hour"!==t&&"day"!==t&&"month"!==t){const i=e.length,r=new Array(i),n=[],a=[],o="5minute"===t;let l=-1/0,c=!1;for(let t=0;t<i;t+=1){const i=Math.floor(t/s),u=t%s,h={index:t,row:i,col:u,slot:0,slots:1};if(r[t]=h,0===u&&(n[i]=h),0===i&&(a[u]=h),o&&!c){const i=e[t].start,s=i.getTime()-6e4*i.getTimezoneOffset();s>l?l=s:c=!0}}if(c){const t=new Map;for(let s=0;s<i;s+=1){const i=e[s].start,n=r[s],a=i.getTime()-6e4*i.getTimezoneOffset(),o=t.get(a);o?(o.repeatedLocalStart=!0,n.repeatedLocalStart=!0):t.set(a,n)}}return{rows:i>0?Math.floor((i-1)/s)+1:1,cols:s,cells:r,firstInRow:n,firstInColumn:a}}const r=[],n="hour"===t,a={rows:1,cols:s,cells:[],firstInRow:[],firstInColumn:[],cellGrid:r};function o(e,t,i){const o=t*s+i,l=r[o];let c;if(l){const s=Array.isArray(l)?l:r[o]=[l];if(c={index:e,row:t,col:i,slot:n?s.length:0,slots:1},s.push(c),n)for(const e of s)e.slots=s.length}else c={index:e,row:t,col:i,slot:0,slots:1},r[o]=c;a.cells.push(c),a.firstInRow[t]??=c,a.firstInColumn[i]??=c,a.rows=t+1}if("day"===t||"month"===t){let i=-1,r=-1,n=NaN;for(let a=0;a<e.length;a+=1){const l=e[a].start;if(!Number.isFinite(l.getTime()))continue;const c="day"===t?(l.getDay()+6)%7:l.getMonth(),u=Math.min(s-1,Math.max(0,c)),h=l.getFullYear();("day"===t?i<0||u<=r:i<0||h!==n)&&(i+=1),r=u,n=h,o(a,i,u)}return a}let l,c=-1;for(let u=0;u<e.length;u+=1){const t=e[u].start;if(!Number.isFinite(t.getTime()))continue;const i=jt(t);i!==l&&(l=i,c+=1),o(u,c,Math.min(s-1,Math.max(0,t.getHours())))}return a}(s,i,r),this._placement=l,this._placementKey={buckets:s,length:s.length,firstStart:n,lastStart:a,interval:i,cols:r});const c=Ut({width:e,cols:r,interval:i,labelWidth:this._shouldShowRowLabels()?Yt(i):0,reserveValues:this._shouldReserveForTileValues()}),{labelWidth:u}=c;let h=c.gap;const d=this._shouldShowXAxisLabels()?18:0,m=l.rows;let g=c.cell;if(void 0!==t&&Number.isFinite(t)){const e=Math.max(0,t-d);h=Math.min(h,Math.floor(e/(4*m-1))),g=Math.max(1,Math.min(g,Math.floor((e-(m-1)*h)/m)))}const p=r*g+Math.max(0,r-1)*h,f=m*g+Math.max(0,m-1)*h,_=d+f,v=Math.max(8,r-1);return{canvasWidth:Math.min(c.width,u+p+v),cols:r,rows:m,cell:g,gap:h,width:c.width,height:_,gridX:u,gridY:d,gridWidth:p,gridHeight:f}}_drawCellValue(e,t,i,s,r,n,a,o,l,c){if(!Number.isFinite(t)||!this._scale)return c;const u=o?(Math.abs(t)>=1e3&&l?l:o).format(t):this._formatCellValue(t,a);if(!u)return c;const h=n?"#111827":"#ffffff",d=n?"rgba(255, 255, 255, 0.26)":"rgba(0, 0, 0, 0.32)",m=s+a/2,g=r+i.cell/2+.5,p=Math.max(4,a-2);return e.strokeStyle!==d&&(e.strokeStyle=d),c!==h&&(e.fillStyle=h),e.strokeText(u,m,g,p),e.fillText(u,m,g,p),h}_formatCellValue(e,t){if(!Number.isFinite(e)||!this._scale)return"";if(Math.abs(e)>=1e3&&t<24)return this._cellNumberFormat("compact:1",{compactDisplay:"short",maximumFractionDigits:1,notation:"compact"}).format(e);const i=mt(Math.abs(this._scale.max-this._scale.min),t);return this._cellNumberFormat(`fixed:${i}`,{maximumFractionDigits:i,minimumFractionDigits:i}).format(e)}_cellNumberFormat(e,t){const i=`${this.hass?.locale?.language??""}|${e}`;let s=this._cellFormatCache.get(i);return s||(this._cellFormatCache.size>=8&&this._cellFormatCache.clear(),s=ye(this.hass?.locale?.language,t),this._cellFormatCache.set(i,s)),s}_boundedCanvasHeight(){if(!this._shouldBoundToGrid())return;const e=this._config?.grid_options?.rows;if("number"!=typeof e||!Number.isFinite(e)||e<=0)return;const t=this._normalized;return t?Math.max(0,function(e){const t=Gt(e);return 56*t+8*Math.max(0,t-1)}(e)-Pt(t,this._layoutState())):void 0}_shouldBoundToGrid(){const e=this._normalized?.layout.bound_to_grid??"auto";if(!0===e)return!0;if(!1===e)return!1;const t=this._config?.grid_options?.rows;return"number"==typeof t&&Number.isFinite(t)&&t>0}_readAxisColors(){const e=getComputedStyle(this);return{textColor:e.getPropertyValue("--secondary-text-color").trim()||"#64748b",gridLine:e.getPropertyValue("--divider-color").trim()||"#d8dee8"}}_drawAxes(e,t,i){if(!this._normalized?.axes.show)return;const{textColor:s,gridLine:r}=i??this._readAxisColors();if(e.save(),e.font="11px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",e.fillStyle=s,e.strokeStyle=r,e.lineWidth=1,this._normalized.axes.x_labels)for(const n of this._xAxisTicks(t)){const i=t.gridX+n.col*(t.cell+t.gap),s="center"===n.align?i+t.cell/2:"right"===n.align?i+t.cell:i;e.textAlign=n.align,e.textBaseline="top",e.fillText(n.label,s,0)}if(this._shouldShowRowLabels()&&t.gridX>=12){e.textAlign="right",e.textBaseline="middle";for(let i=0;i<t.rows;i+=1){const s=this._firstBucketInRow(i);if(!s)continue;const r=t.gridY+i*(t.cell+t.gap)+t.cell/2;e.fillText(this._rowLabel(s.start),t.gridX-8,r,Math.max(1,t.gridX-12))}e.beginPath(),e.moveTo(t.gridX-3.5,t.gridY),e.lineTo(t.gridX-3.5,t.gridY+t.gridHeight),e.stroke()}e.restore()}_handleCanvasMove(e){if(!this._renderLayout||!this._scale||!this._normalized?.tooltip.show)return;const t=e.currentTarget,i=t.getBoundingClientRect();if(i.width<=0||i.height<=0)return void(this._tooltip=void 0);const s=e.clientX-i.left,r=e.clientY-i.top,n=s*this._renderLayout.canvasWidth/i.width,a=r*this._renderLayout.height/i.height,o=this._renderLayout.cell+this._renderLayout.gap;if(n<this._renderLayout.gridX||n>this._renderLayout.gridX+this._renderLayout.gridWidth||a<this._renderLayout.gridY||a>this._renderLayout.gridY+this._renderLayout.gridHeight)return void(this._tooltip=void 0);const l=Math.floor((n-this._renderLayout.gridX)/o),c=Math.floor((a-this._renderLayout.gridY)/o),u=n-this._renderLayout.gridX-l*o,h=a-this._renderLayout.gridY-c*o;if(u>=this._renderLayout.cell||h>=this._renderLayout.cell)return void(this._tooltip=void 0);const d=l<this._renderLayout.cols&&this._placement?function(e,t,i){const s=t*e.cols+i;return e.cellGrid?e.cellGrid[s]:e.cells[s]}(this._placement,c,l):void 0;let m;if(Array.isArray(d)){const e=d[0]?.slots??1;m=d[Math.min(e-1,Math.max(0,Math.floor(u/this._renderLayout.cell*e)))]}else m=d;const g=m?this._buckets[m.index]:void 0;if(!m||!g)return void(this._tooltip=void 0);const p=t.parentElement?.clientWidth||i.width,f=Math.max(0,Math.min(s+12,Math.max(0,p-220))),_=Math.max(4,r-28),v=this.hass?.locale?.language;if(this._tooltip?.bucket===g&&this._tooltipLocale===v&&Math.round(this._tooltip.x)===Math.round(f)&&Math.round(this._tooltip.y)===Math.round(_))return;this._tooltipLocale=v;const y=m.slots>1||m.repeatedLocalStart?` (${function(e){const t=-e.getTimezoneOffset();if(!Number.isFinite(t))return"";const i=t<0?"-":"+",s=Math.abs(t);return`UTC${i}${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`}(g.start)})`:"",b=`${this._formatDate(g.start)}${y} - ${this._formatDate(g.end)}: ${Ce(g.value,this._scale,v)}`;this._tooltip={x:f,y:_,bucket:g,label:b}}_handleCanvasClick(){this._openActiveEntityDetails()}_handleCanvasKeyDown(e){"Enter"!==e.key&&" "!==e.key||(e.preventDefault(),this._openActiveEntityDetails())}_openActiveEntityDetails(){const e=this._normalized?.entities[this._activeIndex];e&&this.dispatchEvent(new CustomEvent("hass-more-info",{bubbles:!0,composed:!0,detail:{entityId:e.entity}}))}_showTileValues(){return this._tileValuesOverride??this._normalized?.tiles.show_values??!1}_shouldReserveForTileValues(){return Boolean(this._normalized?.tiles.show_values||this._normalized?.tiles.show_value_toggle)}_toggleTileValues(e){e.stopPropagation(),this._tileValuesOverride=!this._showTileValues()}_heatmapDescription(e){return`${e} heatmap. X axis ${this._xAxisLabel()}, Y axis ${this._yAxisLabel()}, color ${this._colorAxisLabel()}. Press Enter to open entity details.`}_clearTooltip(){this._tooltip=void 0}_setActiveIndex(e){!this._normalized||e<0||e>=this._normalized.entities.length||(this._activeIndex=e)}_resolveActiveIndex(e,t){return t?Math.max(0,e.entities.findIndex(e=>e.entity===t)):Math.min(this._activeIndex,e.entities.length-1)}_previousEntity(){if(!this._normalized)return;const e=this._normalized.entities.length;this._activeIndex=(this._activeIndex+e-1)%e}_nextEntity(){this._normalized&&(this._activeIndex=(this._activeIndex+1)%this._normalized.entities.length)}_handleSelectChange(e){const t=e.target;this._setActiveIndex(Number(t.value))}_formatEntityState(e){if(this.hass?.formatEntityState)return this.hass.formatEntityState(e);const t=e.attributes.unit_of_measurement?` ${String(e.attributes.unit_of_measurement)}`:"";return`${e.state}${t}`}_formatDate(e){return function(e,t,i){return Number.isNaN(e.getTime())?"":Zt(i,"month"===t?"monthYear":"5minute"===t?"minute":"hour"===t?"hour":"day").format(e)}(e,this._normalized?.bucket.interval??"day",this.hass?.locale?.language)}_xAxisLabel(){return ei(this._normalized?.bucket.interval).x}_yAxisLabel(){return ei(this._normalized?.bucket.interval).y}_colorAxisLabel(){return`${this._bucketValueLabel(this._normalized?.bucket.value)}${this._scale?.unit?` (${this._scale.unit})`:""}`}_bucketValueLabel(e){switch(e){case"mean":return"average value";case"max":return"peak value";case"min":return"low value";case"last":case"state":return"last value";case"sum":return"total";case"delta":case"change":return"change";case"count":return"sample count";case"percent_on":return"percent on";case"duration_on":return"time on";default:return"bucket value"}}_shouldShowRowLabels(){return Boolean(this._normalized?.axes.show&&this._normalized.axes.y_labels&&this._buckets.length>0)}_shouldShowXAxisLabels(){return Boolean(this._normalized?.axes.show&&this._normalized.axes.x_labels&&this._buckets.length>0)}_xAxisTicks(e){const t=this._normalized?.bucket.interval;return"hour"===t?this._timeTicks([0,6,12,18,23]):"5minute"===t?function(){const e=[0,12,24,36,47];return e.map((t,i)=>({col:t,label:ti(5*t),align:0===i?"left":i===e.length-1?"right":"center"}))}():"day"===t?function(e){const t=Zt(e,"weekday");return Array.from({length:7},(e,i)=>({col:i,label:t.format(new Date(2024,0,1+i)),align:"center"}))}(this.hass?.locale?.language):"month"===t?function(e){const t=Zt(e,"month"),i=[0,3,6,9,11];return i.map((e,s)=>({col:e,label:t.format(new Date(2024,e,1)),align:0===s?"left":s===i.length-1?"right":"center"}))}(this.hass?.locale?.language):[{col:0,label:"Start",align:"left"},{col:Math.max(0,e.cols-1),label:"End",align:"right"}]}_timeTicks(e){return e.map((t,i)=>{const s=this._firstBucketInColumn(t);return{col:t,label:s?this._formatHour(s.start):String(t),align:0===i?"left":i===e.length-1?"right":"center"}})}_firstBucketInRow(e){const t=this._placement?.firstInRow[e];return t?this._buckets[t.index]:void 0}_firstBucketInColumn(e){const t=this._placement?.firstInColumn[e];return t?this._buckets[t.index]:void 0}_formatHour(e){return function(e,t){const i=Zt(t,"hourOnly").formatToParts(e);let s="";for(const r of i)"hour"!==r.type&&"dayPeriod"!==r.type||(s+=r.value.toLowerCase().replace(/\s/g,""));return s}(e,this.hass?.locale?.language)}_rowLabel(e){return function(e,t,i){return Number.isNaN(e.getTime())?"":Zt(i,"month"===t?"year":"5minute"===t?"minute":"day").format(e)}(e,this._normalized?.bucket.interval??"day",this.hass?.locale?.language)}static{this.styles=n`
    :host {
      box-sizing: border-box;
      display: block;
    }

    ha-card {
      box-sizing: border-box;
      overflow: hidden;
      width: 100%;
    }

    ha-card.grid-bound {
      max-width: 100%;
    }

    .header {
      align-items: flex-start;
      display: flex;
      gap: 12px;
      justify-content: space-between;
      padding: 16px 16px 8px;
    }

    .title {
      color: var(--primary-text-color);
      font-size: 18px;
      font-weight: 600;
      line-height: 1.25;
    }

    .subtitle {
      color: var(--secondary-text-color);
      font-size: 12px;
      line-height: 1.4;
      margin-top: 2px;
    }

    .state-chip {
      background: var(--secondary-background-color);
      border: 1px solid var(--divider-color);
      border-radius: 999px;
      color: var(--primary-text-color);
      font-size: 12px;
      line-height: 1;
      padding: 7px 10px;
      white-space: nowrap;
    }

    .header-actions {
      align-items: center;
      display: flex;
      flex: 0 0 auto;
      gap: 6px;
    }

    .tile-value-toggle {
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      line-height: 1;
      min-height: 28px;
      padding: 0 8px;
      white-space: nowrap;
    }

    .nav {
      align-items: center;
      display: flex;
      gap: 8px;
      padding: 0 16px 10px;
    }

    .tabs {
      flex-wrap: wrap;
    }

    button,
    select {
      background: var(--secondary-background-color);
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      color: var(--primary-text-color);
      font: inherit;
      min-height: 32px;
    }

    button {
      cursor: pointer;
      padding: 0 10px;
    }

    button.active {
      background: var(--primary-color);
      border-color: var(--primary-color);
      color: var(--text-primary-color);
    }

    .arrows {
      justify-content: space-between;
    }

    .arrows span {
      color: var(--primary-text-color);
      font-weight: 600;
    }

    .dots button {
      border-radius: 50%;
      height: 12px;
      min-height: 12px;
      padding: 0;
      width: 12px;
    }

    .body {
      padding: 0 16px 16px;
    }

    .grid-bound .body {
      overflow: hidden;
    }

    .canvas-wrap {
      min-height: 88px;
      position: relative;
    }

    .grid-bound .canvas-wrap {
      min-height: 0;
      overflow: visible;
    }

    .grid-bound .canvas-clip {
      overflow: hidden;
    }

    .axis-key {
      align-items: center;
      color: var(--secondary-text-color);
      display: flex;
      flex-wrap: wrap;
      font-size: 12px;
      gap: 8px 14px;
      margin: 0 0 8px;
    }

    .axis-key b {
      color: var(--primary-text-color);
      font-weight: 700;
      margin-right: 3px;
    }

    canvas {
      display: block;
      max-width: 100%;
    }

    .status {
      background: var(--secondary-background-color);
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      box-sizing: border-box;
      color: var(--secondary-text-color);
      font-size: 11px;
      line-height: 1.25;
      margin-bottom: 8px;
      max-width: 100%;
      overflow: hidden;
      padding: 6px 8px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .status.warning {
      border-color: var(--warning-color, #f2c14e);
      color: var(--primary-text-color);
    }

    .status.warning[data-empty-grid] {
      white-space: normal;
    }

    .status.error {
      border-color: var(--error-color, #db4437);
      color: var(--error-color, #db4437);
    }

    .summary {
      color: var(--secondary-text-color);
      display: flex;
      flex-wrap: wrap;
      font-size: 12px;
      gap: 10px;
      justify-content: space-between;
      margin-top: 10px;
    }

    .legend {
      align-items: center;
      color: var(--secondary-text-color);
      display: grid;
      font-size: 12px;
      gap: 8px;
      grid-template-columns: auto 1fr auto;
      margin-top: 12px;
    }

    .legend-bar {
      border: 1px solid var(--divider-color);
      border-radius: 999px;
      height: 9px;
    }

    .tooltip {
      background: var(--card-background-color);
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      box-shadow: var(--ha-card-box-shadow, 0 2px 8px rgba(0, 0, 0, 0.22));
      color: var(--primary-text-color);
      font-size: 12px;
      box-sizing: border-box;
      max-width: min(100%, ${220}px);
      overflow-wrap: anywhere;
      padding: 6px 8px;
      pointer-events: none;
      position: absolute;
      z-index: 1;
    }

    .empty {
      color: var(--secondary-text-color);
      padding: 16px;
    }
  `}},ni=class extends ae{constructor(...e){super(...e),this._form=function(){const e=new Set(gt),t=Object.values(de).filter(t=>e.has(t.bucket.value)).map(e=>e.id);return{schema:[{name:"title",selector:{text:{}}},{name:"entities",required:!0,selector:{entity:{domain:"sensor",multiple:!0,reorder:!0}}},{name:"debug",selector:{boolean:{}}},{type:"expandable",name:"range",title:"Range",schema:[{name:"hours",selector:{number:{min:1,max:720,mode:"box"}}},{name:"days",selector:{number:{min:1,max:365,mode:"box"}}},{name:"align",selector:{select:{options:[{value:"day",label:"Fixed days, 00:00-23:59"},{value:"rolling",label:"Rolling window"}]}}}]},{type:"expandable",name:"bucket",title:"Bucket",schema:[{name:"interval",selector:{select:{options:[...Ue]}}},{name:"value",selector:{select:{options:[...gt]}}}]},{type:"expandable",name:"scale",title:"Scale",schema:[{name:"preset",selector:{select:{options:t}}},{name:"min",selector:{number:{mode:"box"}}},{name:"max",selector:{number:{mode:"box"}}},{name:"unit",selector:{text:{}}},{name:"sensitivity",selector:{number:{min:.2,max:4,step:.1,mode:"slider"}}},{name:"outlier_clip",selector:{number:{min:0,max:20,step:.5,mode:"box"}}}]},{type:"expandable",name:"tiles",title:"Tiles",schema:[{name:"show_values",selector:{boolean:{}}},{name:"show_value_toggle",selector:{boolean:{}}}]},{type:"expandable",name:"data",title:"Data",schema:[{name:"provider",selector:{select:{options:["auto","statistics","history"]}}},{name:"refresh_interval",selector:{number:{min:0,max:86400,mode:"box"}}},{name:"defer_until_visible",selector:{boolean:{}}},{name:"max_concurrent_requests",selector:{number:{min:1,max:8,mode:"box"}}},{name:"max_cells",selector:{number:{min:1,max:5e4,mode:"box"}}}]}],computeLabel:e=>e.name&&Object.hasOwn(Tt,e.name)?Tt[e.name]:void 0,computeHelper:e=>e.name&&Object.hasOwn(Nt,e.name)?Nt[e.name]:void 0}}()}static{this.properties={hass:{attribute:!1},_config:{state:!0,hasChanged:()=>!0}}}setConfig(e){this._config=e}render(){return this._config?B`
      <ha-form
        .hass=${this.hass}
        .data=${function(e){const{entity:t,...i}=e;return Array.isArray(i.scale?.outlier_clip)&&(i.scale={...i.scale},delete i.scale.outlier_clip),{...i,entities:Ft(e)}}(this._config)}
        .schema=${this._form.schema}
        .computeLabel=${this._form.computeLabel}
        .computeHelper=${this._form.computeHelper}
        @value-changed=${this._handleValueChanged}
      ></ha-form>
      ${this._renderEntityNameEditor()}
    `:j}_handleValueChanged(e){this._config&&e.detail.value&&this._applyConfig(function(e,t,i){const{entity:s,title:r,debug:n,...a}=e,o=t.entities;let l=Ft(e);Array.isArray(o)?l=o.filter(e=>"string"==typeof e&&e.length>0):"string"==typeof o&&o&&(l=[o]);const c={...a,entities:Lt(e,l)};"string"==typeof t.title&&t.title.trim()&&(c.title=t.title),"boolean"==typeof t.debug&&(c.debug=t.debug);for(const u of i.schema){if(!u.schema)continue;const i=u.name,s={...e[i]},r=t[i];for(const{name:e}of u.schema){const t=r?.[e];"outlier_clip"===e&&Array.isArray(s[e])&&"number"!=typeof t||(null==t?delete s[e]:s[e]=t)}Object.keys(s).length?c[i]=s:delete c[i]}return c}(this._config,e.detail.value,this._form))}_renderEntityNameEditor(){if(!this._config)return j;const e=zt(this._config);return 0===e.length?j:B`
      <section class="editor-section" aria-label="Entity labels">
        <div class="editor-title">Entity labels</div>
        <div class="editor-helper">
          Optional tab/card labels. Leave blank to use Home Assistant's entity name.
        </div>
        ${e.map((e,t)=>{const i="string"==typeof e?e:e.entity,s="string"==typeof e?"":e.name??"";return B`
            <label class="alias-row">
              <span class="alias-copy">
                <span class="alias-entity">${i}</span>
                <span class="alias-default">${this._defaultEntityName(i)}</span>
              </span>
              <input
                .value=${s}
                placeholder="Use Home Assistant name"
                @input=${e=>this._handleEntityNameInput(t,e)}
              />
            </label>
          `})}
      </section>
    `}_handleEntityNameInput(e,t){if(!this._config)return;const i=t.target;this._applyConfig(function(e,t,i){const s=i.trim(),r=structuredClone(zt(e)).map((e,i)=>{if(i!==t)return e;const r="string"==typeof e?e:e.entity,n="string"==typeof e?{entity:r}:e;return s?n.name=s:delete n.name,1===Object.keys(n).length?r:n}),n={...e,entities:r};return delete n.entity,n}(this._config,e,i.value))}_defaultEntityName(e){const t=Qe(this.hass,e);return t&&this.hass?.formatEntityName?this.hass.formatEntityName(t):t?.attributes.friendly_name?String(t.attributes.friendly_name):e}_applyConfig(e){delete e.entity,this._config=e,this.dispatchEvent(new CustomEvent("config-changed",{bubbles:!0,composed:!0,detail:{config:e}}))}static{this.styles=n`
    .editor-section {
      border-top: 1px solid var(--divider-color);
      margin-top: 16px;
      padding-top: 16px;
    }

    .editor-title {
      color: var(--primary-text-color);
      font-size: 14px;
      font-weight: 500;
      margin-bottom: 4px;
    }

    .editor-helper {
      color: var(--secondary-text-color);
      font-size: 12px;
      line-height: 1.4;
      margin-bottom: 12px;
    }

    .alias-row {
      align-items: center;
      display: grid;
      gap: 10px;
      grid-template-columns: minmax(0, 1fr) minmax(140px, 220px);
      margin: 0 0 10px;
    }

    .alias-copy {
      min-width: 0;
    }

    .alias-entity,
    .alias-default {
      display: block;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .alias-entity {
      color: var(--primary-text-color);
      font-size: 13px;
    }

    .alias-default {
      color: var(--secondary-text-color);
      font-size: 12px;
      margin-top: 2px;
    }

    input {
      background: var(--input-fill-color, var(--secondary-background-color));
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      box-sizing: border-box;
      color: var(--primary-text-color);
      font: inherit;
      min-height: 40px;
      padding: 8px 10px;
      width: 100%;
    }

    input::placeholder {
      color: var(--secondary-text-color);
    }

    input:focus {
      border-color: var(--primary-color);
      outline: none;
    }

    @media (max-width: 640px) {
      .alias-row {
        grid-template-columns: 1fr;
      }
    }
  `}};if(customElements.get("universal-heatmap-card")||customElements.define(Pe,ri),customElements.get(ii)||customElements.define(ii,ni),"undefined"!=typeof window){const e=window.customCards??=[];e.some(e=>"universal-heatmap-card"===e?.type)||e.push({type:Pe,name:Re,preview:!0,description:"Canvas heatmaps for Home Assistant recorder statistics and short history ranges.",documentationURL:"https://github.com/gcs8/universal-heatmap-card"})}console.info(`%c${Re}%c 0.1.6`,"color: #3a6ea5; font-weight: 700;","color: inherit;");