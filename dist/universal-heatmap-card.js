// node_modules/@lit/reactive-element/css-tag.js
/**
* @license
* Copyright 2019 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
var e = globalThis, t = e.ShadowRoot && (e.ShadyCSS === void 0 || e.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, n = Symbol(), r = /* @__PURE__ */ new WeakMap(), i = class {
	constructor(e, t, r) {
		if (this._$cssResult$ = !0, r !== n) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
		this.cssText = e, this.t = t;
	}
	get styleSheet() {
		let e = this.o, n = this.t;
		if (t && e === void 0) {
			let t = n !== void 0 && n.length === 1;
			t && (e = r.get(n)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), t && r.set(n, e));
		}
		return e;
	}
	toString() {
		return this.cssText;
	}
}, a = (e) => new i(typeof e == "string" ? e : e + "", void 0, n), o = (e, ...t) => new i(e.length === 1 ? e[0] : t.reduce((t, n, r) => t + ((e) => {
	if (!0 === e._$cssResult$) return e.cssText;
	if (typeof e == "number") return e;
	throw Error("Value passed to 'css' function must be a 'css' function result: " + e + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
})(n) + e[r + 1], e[0]), e, n), s = (n, r) => {
	if (t) n.adoptedStyleSheets = r.map((e) => e instanceof CSSStyleSheet ? e : e.styleSheet);
	else for (let t of r) {
		let r = document.createElement("style"), i = e.litNonce;
		i !== void 0 && r.setAttribute("nonce", i), r.textContent = t.cssText, n.appendChild(r);
	}
}, c = t ? (e) => e : (e) => e instanceof CSSStyleSheet ? ((e) => {
	let t = "";
	for (let n of e.cssRules) t += n.cssText;
	return a(t);
})(e) : e, { is: l, defineProperty: u, getOwnPropertyDescriptor: d, getOwnPropertyNames: f, getOwnPropertySymbols: p, getPrototypeOf: ee } = Object, m = globalThis, h = m.trustedTypes, te = h ? h.emptyScript : "", ne = m.reactiveElementPolyfillSupport, g = (e, t) => e, re = {
	toAttribute(e, t) {
		/**
		* @license
		* Copyright 2017 Google LLC
		* SPDX-License-Identifier: BSD-3-Clause
		*/
		switch (t) {
			case Boolean:
				e = e ? te : null;
				break;
			case Object:
			case Array: e = e == null ? e : JSON.stringify(e);
		}
		return e;
	},
	fromAttribute(e, t) {
		let n = e;
		switch (t) {
			case Boolean:
				n = e !== null;
				break;
			case Number:
				n = e === null ? null : Number(e);
				break;
			case Object:
			case Array: try {
				n = JSON.parse(e);
			} catch {
				n = null;
			}
		}
		return n;
	}
}, ie = (e, t) => !l(e, t), ae = {
	attribute: !0,
	type: String,
	converter: re,
	reflect: !1,
	useDefault: !1,
	hasChanged: ie
};
Symbol.metadata ??= Symbol("metadata"), m.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var _ = class extends HTMLElement {
	static addInitializer(e) {
		this._$Ei(), (this.l ??= []).push(e);
	}
	static get observedAttributes() {
		return this.finalize(), this._$Eh && [...this._$Eh.keys()];
	}
	static createProperty(e, t = ae) {
		if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(e, t), !t.noAccessor) {
			let n = Symbol(), r = this.getPropertyDescriptor(e, n, t);
			r !== void 0 && u(this.prototype, e, r);
		}
	}
	static getPropertyDescriptor(e, t, n) {
		let { get: r, set: i } = d(this.prototype, e) ?? {
			get() {
				return this[t];
			},
			set(e) {
				this[t] = e;
			}
		};
		return {
			get: r,
			set(t) {
				let a = r?.call(this);
				i?.call(this, t), this.requestUpdate(e, a, n);
			},
			configurable: !0,
			enumerable: !0
		};
	}
	static getPropertyOptions(e) {
		return this.elementProperties.get(e) ?? ae;
	}
	static _$Ei() {
		if (this.hasOwnProperty(g("elementProperties"))) return;
		let e = ee(this);
		e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
	}
	static finalize() {
		if (this.hasOwnProperty(g("finalized"))) return;
		if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(g("properties"))) {
			let e = this.properties, t = [...f(e), ...p(e)];
			for (let n of t) this.createProperty(n, e[n]);
		}
		let e = this[Symbol.metadata];
		if (e !== null) {
			let t = litPropertyMetadata.get(e);
			if (t !== void 0) for (let [e, n] of t) this.elementProperties.set(e, n);
		}
		this._$Eh = /* @__PURE__ */ new Map();
		for (let [e, t] of this.elementProperties) {
			let n = this._$Eu(e, t);
			n !== void 0 && this._$Eh.set(n, e);
		}
		this.elementStyles = this.finalizeStyles(this.styles);
	}
	static finalizeStyles(e) {
		let t = [];
		if (Array.isArray(e)) {
			let n = new Set(e.flat(1 / 0).reverse());
			for (let e of n) t.unshift(c(e));
		} else e !== void 0 && t.push(c(e));
		return t;
	}
	static _$Eu(e, t) {
		let n = t.attribute;
		return !1 === n ? void 0 : typeof n == "string" ? n : typeof e == "string" ? e.toLowerCase() : void 0;
	}
	constructor() {
		super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
	}
	_$Ev() {
		this._$ES = new Promise((e) => this.enableUpdating = e), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((e) => e(this));
	}
	addController(e) {
		(this._$EO ??= /* @__PURE__ */ new Set()).add(e), this.renderRoot !== void 0 && this.isConnected && e.hostConnected?.();
	}
	removeController(e) {
		this._$EO?.delete(e);
	}
	_$E_() {
		let e = /* @__PURE__ */ new Map(), t = this.constructor.elementProperties;
		for (let n of t.keys()) this.hasOwnProperty(n) && (e.set(n, this[n]), delete this[n]);
		e.size > 0 && (this._$Ep = e);
	}
	createRenderRoot() {
		let e = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
		return s(e, this.constructor.elementStyles), e;
	}
	connectedCallback() {
		this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((e) => e.hostConnected?.());
	}
	enableUpdating(e) {}
	disconnectedCallback() {
		this._$EO?.forEach((e) => e.hostDisconnected?.());
	}
	attributeChangedCallback(e, t, n) {
		this._$AK(e, n);
	}
	_$ET(e, t) {
		let n = this.constructor.elementProperties.get(e), r = this.constructor._$Eu(e, n);
		if (r !== void 0 && !0 === n.reflect) {
			let i = (n.converter?.toAttribute === void 0 ? re : n.converter).toAttribute(t, n.type);
			this._$Em = e, i == null ? this.removeAttribute(r) : this.setAttribute(r, i), this._$Em = null;
		}
	}
	_$AK(e, t) {
		let n = this.constructor, r = n._$Eh.get(e);
		if (r !== void 0 && this._$Em !== r) {
			let e = n.getPropertyOptions(r), i = typeof e.converter == "function" ? { fromAttribute: e.converter } : e.converter?.fromAttribute === void 0 ? re : e.converter;
			this._$Em = r;
			let a = i.fromAttribute(t, e.type);
			this[r] = a ?? this._$Ej?.get(r) ?? a, this._$Em = null;
		}
	}
	requestUpdate(e, t, n, r = !1, i) {
		if (e !== void 0) {
			let a = this.constructor;
			if (!1 === r && (i = this[e]), n ??= a.getPropertyOptions(e), !((n.hasChanged ?? ie)(i, t) || n.useDefault && n.reflect && i === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, n)))) return;
			this.C(e, t, n);
		}
		!1 === this.isUpdatePending && (this._$ES = this._$EP());
	}
	C(e, t, { useDefault: n, reflect: r, wrapped: i }, a) {
		n && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, a ?? t ?? this[e]), !0 !== i || a !== void 0) || (this._$AL.has(e) || (this.hasUpdated || n || (t = void 0), this._$AL.set(e, t)), !0 === r && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
	}
	async _$EP() {
		this.isUpdatePending = !0;
		try {
			await this._$ES;
		} catch (e) {
			Promise.reject(e);
		}
		let e = this.scheduleUpdate();
		return e != null && await e, !this.isUpdatePending;
	}
	scheduleUpdate() {
		return this.performUpdate();
	}
	performUpdate() {
		if (!this.isUpdatePending) return;
		if (!this.hasUpdated) {
			if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
				for (let [e, t] of this._$Ep) this[e] = t;
				this._$Ep = void 0;
			}
			let e = this.constructor.elementProperties;
			if (e.size > 0) for (let [t, n] of e) {
				let { wrapped: e } = n, r = this[t];
				!0 !== e || this._$AL.has(t) || r === void 0 || this.C(t, void 0, n, r);
			}
		}
		let e = !1, t = this._$AL;
		try {
			e = this.shouldUpdate(t), e ? (this.willUpdate(t), this._$EO?.forEach((e) => e.hostUpdate?.()), this.update(t)) : this._$EM();
		} catch (t) {
			throw e = !1, this._$EM(), t;
		}
		e && this._$AE(t);
	}
	willUpdate(e) {}
	_$AE(e) {
		this._$EO?.forEach((e) => e.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(e)), this.updated(e);
	}
	_$EM() {
		this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = !1;
	}
	get updateComplete() {
		return this.getUpdateComplete();
	}
	getUpdateComplete() {
		return this._$ES;
	}
	shouldUpdate(e) {
		return !0;
	}
	update(e) {
		this._$Eq &&= this._$Eq.forEach((e) => this._$ET(e, this[e])), this._$EM();
	}
	updated(e) {}
	firstUpdated(e) {}
};
_.elementStyles = [], _.shadowRootOptions = { mode: "open" }, _[g("elementProperties")] = /* @__PURE__ */ new Map(), _[g("finalized")] = /* @__PURE__ */ new Map(), ne?.({ ReactiveElement: _ }), (m.reactiveElementVersions ??= []).push("2.1.2");
// node_modules/lit-html/lit-html.js
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
var oe = globalThis, se = (e) => e, v = oe.trustedTypes, ce = v ? v.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, le = "$lit$", y = `lit$${Math.random().toFixed(9).slice(2)}$`, ue = "?" + y, de = `<${ue}>`, b = document, x = () => b.createComment(""), S = (e) => e === null || typeof e != "object" && typeof e != "function", fe = Array.isArray, pe = (e) => fe(e) || typeof e?.[Symbol.iterator] == "function", me = "[ 	\n\f\r]", C = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, he = /-->/g, ge = />/g, w = RegExp(`>|${me}(?:([^\\s"'>=/]+)(${me}*=${me}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`, "g"), _e = /'/g, ve = /"/g, ye = /^(?:script|style|textarea|title)$/i, T = ((e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}))(1), E = Symbol.for("lit-noChange"), D = Symbol.for("lit-nothing"), be = /* @__PURE__ */ new WeakMap(), O = b.createTreeWalker(b, 129);
function xe(e, t) {
	if (!fe(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return ce === void 0 ? t : ce.createHTML(t);
}
var Se = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = C;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, c = o.exec(n), c !== null);) u = o.lastIndex, o === C ? c[1] === "!--" ? o = he : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = w) : (ye.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = w) : o = ge : o === w ? c[0] === ">" ? (o = i ?? C, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? w : c[3] === "\"" ? ve : _e) : o === ve || o === _e ? o = w : o === he || o === ge ? o = C : (o = w, i = void 0);
		let d = o === w && e[t + 1].startsWith("/>") ? " " : "";
		a += o === C ? n + de : l >= 0 ? (r.push(s), n.slice(0, l) + le + n.slice(l) + y + d) : n + y + (l === -2 ? t : d);
	}
	return [xe(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, Ce = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = Se(t, n);
		if (this.el = e.createElement(l, r), O.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = O.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(le)) {
					let t = u[o++], n = i.getAttribute(e).split(y), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? Ee : r[1] === "?" ? De : r[1] === "@" ? Oe : A
					}), i.removeAttribute(e);
				} else e.startsWith(y) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (ye.test(i.tagName)) {
					let e = i.textContent.split(y), t = e.length - 1;
					if (t > 0) {
						i.textContent = v ? v.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], x()), O.nextNode(), c.push({
							type: 2,
							index: ++a
						});
						i.append(e[t], x());
					}
				}
			} else if (i.nodeType === 8) {
				if (i.data === ue) c.push({
					type: 2,
					index: a
				});
				else {
					let e = -1;
					for (; (e = i.data.indexOf(y, e + 1)) !== -1;) c.push({
						type: 7,
						index: a
					}), e += y.length - 1;
				}
			}
			a++;
		}
	}
	static createElement(e, t) {
		let n = b.createElement("template");
		return n.innerHTML = e, n;
	}
};
function k(e, t, n = e, r) {
	if (t === E) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = S(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e), i._$AT(e, n, r)), r === void 0 ? n._$Cl = i : (n._$Co ??= [])[r] = i), i !== void 0 && (t = k(e, i._$AS(e, t.values), i, r)), t;
}
var we = class {
	constructor(e, t) {
		this._$AV = [], this._$AN = void 0, this._$AD = e, this._$AM = t;
	}
	get parentNode() {
		return this._$AM.parentNode;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	u(e) {
		let { el: { content: t }, parts: n } = this._$AD, r = (e?.creationScope ?? b).importNode(t, !0);
		O.currentNode = r;
		let i = O.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new Te(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new ke(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = O.nextNode(), a++);
		}
		return O.currentNode = b, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, Te = class e {
	get _$AU() {
		return this._$AM?._$AU ?? this._$Cv;
	}
	constructor(e, t, n, r) {
		this.type = 2, this._$AH = D, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = n, this.options = r, this._$Cv = r?.isConnected ?? !0;
	}
	get parentNode() {
		let e = this._$AA.parentNode, t = this._$AM;
		return t !== void 0 && e?.nodeType === 11 && (e = t.parentNode), e;
	}
	get startNode() {
		return this._$AA;
	}
	get endNode() {
		return this._$AB;
	}
	_$AI(e, t = this) {
		e = k(this, e, t), S(e) ? e === D || e == null || e === "" ? (this._$AH !== D && this._$AR(), this._$AH = D) : e !== this._$AH && e !== E && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? pe(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== D && S(this._$AH) ? this._$AA.nextSibling.data = e : this.T(b.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = Ce.createElement(xe(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new we(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = be.get(e.strings);
		return t === void 0 && be.set(e.strings, t = new Ce(e)), t;
	}
	k(t) {
		fe(this._$AH) || (this._$AH = [], this._$AR());
		let n = this._$AH, r, i = 0;
		for (let a of t) i === n.length ? n.push(r = new e(this.O(x()), this.O(x()), this, this.options)) : r = n[i], r._$AI(a), i++;
		i < n.length && (this._$AR(r && r._$AB.nextSibling, i), n.length = i);
	}
	_$AR(e = this._$AA.nextSibling, t) {
		for (this._$AP?.(!1, !0, t); e !== this._$AB;) {
			let t = se(e).nextSibling;
			se(e).remove(), e = t;
		}
	}
	setConnected(e) {
		this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
	}
}, A = class {
	get tagName() {
		return this.element.tagName;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	constructor(e, t, n, r, i) {
		this.type = 1, this._$AH = D, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = i, n.length > 2 || n[0] !== "" || n[1] !== "" ? (this._$AH = Array(n.length - 1).fill(/* @__PURE__ */ new String()), this.strings = n) : this._$AH = D;
	}
	_$AI(e, t = this, n, r) {
		let i = this.strings, a = !1;
		if (i === void 0) e = k(this, e, t, 0), a = !S(e) || e !== this._$AH && e !== E, a && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) s = k(this, r[n + o], t, o), s === E && (s = this._$AH[o]), a ||= !S(s) || s !== this._$AH[o], s === D ? e = D : e !== D && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === D ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, Ee = class extends A {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === D ? void 0 : e;
	}
}, De = class extends A {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== D);
	}
}, Oe = class extends A {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = k(this, e, t, 0) ?? D) === E) return;
		let n = this._$AH, r = e === D && n !== D || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== D && (n === D || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, ke = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		k(this, e);
	}
}, Ae = oe.litHtmlPolyfillSupport;
Ae?.(Ce, Te), (oe.litHtmlVersions ??= []).push("3.3.3");
var je = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new Te(t.insertBefore(x(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, Me = globalThis, j = class extends _ {
	constructor() {
		/**
		* @license
		* Copyright 2017 Google LLC
		* SPDX-License-Identifier: BSD-3-Clause
		*/
		super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return this.renderOptions.renderBefore ??= e.firstChild, e;
	}
	update(e) {
		let t = this.render();
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = je(t, this.renderRoot, this.renderOptions);
	}
	connectedCallback() {
		super.connectedCallback(), this._$Do?.setConnected(!0);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._$Do?.setConnected(!1);
	}
	render() {
		return E;
	}
};
j._$litElement$ = !0, j.finalized = !0, Me.litElementHydrateSupport?.({ LitElement: j });
var Ne = Me.litElementPolyfillSupport;
Ne?.({ LitElement: j }), (Me.litElementVersions ??= []).push("4.2.2");
// src/presets.ts
var Pe = [
	{
		value: 55,
		color: "#315f9d",
		label: "Cool"
	},
	{
		value: 68,
		color: "#58a4b0",
		label: "Comfort"
	},
	{
		value: 76,
		color: "#f2c14e",
		label: "Warm"
	},
	{
		value: 85,
		color: "#d94841",
		label: "Hot"
	}
], Fe = [
	{
		value: 13,
		color: "#315f9d",
		label: "Cool"
	},
	{
		value: 20,
		color: "#58a4b0",
		label: "Comfort"
	},
	{
		value: 24.5,
		color: "#f2c14e",
		label: "Warm"
	},
	{
		value: 29.5,
		color: "#d94841",
		label: "Hot"
	}
], Ie = Fe.map((e) => ({
	...e,
	value: e.value + 273.15
})), M = [
	{
		value: 0,
		color: "#2f6f9f"
	},
	{
		value: 50,
		color: "#5aa469"
	},
	{
		value: 75,
		color: "#f2c14e"
	},
	{
		value: 100,
		color: "#c44536"
	}
], Le = [
	{
		value: 0,
		color: "#2f6f9f"
	},
	{
		value: .5,
		color: "#5aa469"
	},
	{
		value: .75,
		color: "#f2c14e"
	},
	{
		value: 1,
		color: "#c44536"
	}
], Re = [
	{
		value: 0,
		color: "#c44536",
		label: "Low"
	},
	{
		value: 35,
		color: "#f2c14e",
		label: "Watch"
	},
	{
		value: 70,
		color: "#5aa469",
		label: "Good"
	},
	{
		value: 100,
		color: "#2f6f9f",
		label: "Full"
	}
], ze = {
	auto: {
		id: "auto",
		label: "Auto",
		range: { days: 30 },
		bucket: {
			interval: "day",
			value: "mean"
		},
		scale: {
			preset: "auto",
			stops: [
				{
					value: 0,
					color: "#3a6ea5"
				},
				{
					value: .5,
					color: "#6fbf73"
				},
				{
					value: 1,
					color: "#f6c85f"
				}
			]
		}
	},
	temperature: {
		id: "temperature",
		label: "Temperature",
		range: { days: 30 },
		bucket: {
			interval: "day",
			value: "mean"
		},
		scale: {
			preset: "temperature",
			unit: "°",
			stops: Pe
		}
	},
	humidity: {
		id: "humidity",
		label: "Humidity",
		range: { days: 30 },
		bucket: {
			interval: "day",
			value: "mean"
		},
		scale: {
			preset: "humidity",
			min: 0,
			max: 100,
			unit: "%",
			stops: M
		}
	},
	power: {
		id: "power",
		label: "Power",
		range: { days: 14 },
		bucket: {
			interval: "hour",
			value: "mean"
		},
		scale: {
			preset: "power",
			stops: Le
		},
		highIsBad: !0
	},
	energy_delta: {
		id: "energy_delta",
		label: "Energy Delta",
		range: { days: 30 },
		bucket: {
			interval: "day",
			value: "change"
		},
		scale: {
			preset: "energy_delta",
			stops: Le
		}
	},
	percent_health: {
		id: "percent_health",
		label: "Percent Health",
		range: { days: 90 },
		bucket: {
			interval: "day",
			value: "min"
		},
		scale: {
			preset: "percent_health",
			min: 0,
			max: 100,
			unit: "%",
			stops: Re
		}
	},
	percent_utilization: {
		id: "percent_utilization",
		label: "Percent Utilization",
		range: { days: 30 },
		bucket: {
			interval: "day",
			value: "mean"
		},
		scale: {
			preset: "percent_utilization",
			min: 0,
			max: 100,
			unit: "%",
			stops: M
		},
		highIsBad: !0
	},
	filter_life: {
		id: "filter_life",
		label: "Filter Life",
		range: { days: 90 },
		bucket: {
			interval: "day",
			value: "min"
		},
		scale: {
			preset: "filter_life",
			min: 0,
			max: 100,
			unit: "%",
			stops: Re
		}
	},
	filter_load: {
		id: "filter_load",
		label: "Filter Load",
		range: { days: 90 },
		bucket: {
			interval: "day",
			value: "max"
		},
		scale: {
			preset: "filter_load",
			min: 0,
			max: 100,
			unit: "%",
			stops: M
		},
		highIsBad: !0
	},
	filter_dp: {
		id: "filter_dp",
		label: "Filter Differential Pressure",
		range: { days: 30 },
		bucket: {
			interval: "hour",
			value: "max"
		},
		scale: {
			preset: "filter_dp",
			stops: Le
		},
		highIsBad: !0
	},
	binary_runtime: {
		id: "binary_runtime",
		label: "Binary Runtime",
		range: { days: 14 },
		bucket: {
			interval: "hour",
			value: "percent_on"
		},
		scale: {
			preset: "binary_runtime",
			min: 0,
			max: 100,
			unit: "%",
			stops: M
		}
	},
	battery: {
		id: "battery",
		label: "Battery",
		range: { days: 90 },
		bucket: {
			interval: "day",
			value: "min"
		},
		scale: {
			preset: "battery",
			min: 0,
			max: 100,
			unit: "%",
			stops: Re
		}
	},
	signal_quality: {
		id: "signal_quality",
		label: "Signal Quality",
		range: { days: 30 },
		bucket: {
			interval: "day",
			value: "min"
		},
		scale: {
			preset: "signal_quality",
			stops: [
				{
					value: 0,
					color: "#c44536"
				},
				{
					value: .5,
					color: "#f2c14e"
				},
				{
					value: 1,
					color: "#5aa469"
				}
			]
		}
	}
};
function Be(e) {
	return typeof e != "string" || !Object.hasOwn(ze, e) ? ze.auto : ze[e];
}
function Ve(e) {
	return String(e ?? "").trim().normalize("NFKC").toLowerCase();
}
function He(e, t) {
	if (e.id !== "temperature") return e.scale;
	let n = Ve(t?.attributes.unit_of_measurement);
	if (n === "k") return {
		...e.scale,
		stops: Ie,
		unit: "K"
	};
	let r = String(t?.attributes.device_class ?? "").toLowerCase();
	return n === "°c" || n === "c" && r === "temperature" ? {
		...e.scale,
		stops: Fe
	} : e.scale;
}
var Ue = /* @__PURE__ */ new Set([
	"pa",
	"hpa",
	"kpa",
	"mpa",
	"mbar",
	"bar",
	"psi",
	"inhg",
	"mmhg",
	"inh2o"
]);
function We(e, t) {
	return e === "pressure" || e === "atmospheric_pressure" || Ue.has(t);
}
function Ge(e) {
	if (!e) return "auto";
	let t = e.entity_id, n = t.split(".")[0] ?? "", r = String(e.attributes.device_class ?? "").toLowerCase(), i = Ve(e.attributes.unit_of_measurement), a = String(e.attributes.friendly_name ?? t).toLowerCase();
	if (n === "binary_sensor") return "binary_runtime";
	let o = `${a} ${t}`.replaceAll("_", " "), s = i === "k" && !r && /\btemp(?:erature)?\b/i.test(o) && !/colou?r/i.test(o);
	return r === "temperature" || i === "°f" || i === "°c" || s ? "temperature" : r === "humidity" ? "humidity" : r === "signal_strength" ? "signal_quality" : i === "%" ? r === "battery" || !r && a.includes("battery") ? "battery" : a.includes("life") || a.includes("health") ? "percent_health" : a.includes("load") || a.includes("utilization") ? "percent_utilization" : "humidity" : r === "power" || i === "w" || i === "kw" ? "power" : r === "energy" || i === "wh" || i === "kwh" ? "energy_delta" : r === "battery" ? "battery" : We(r, i) ? a.includes("filter") || a.includes("static") || a.includes("differential") || /\bdp\b/.test(a) ? "filter_dp" : "auto" : !i && a.includes("filter") && a.includes("life") ? "filter_life" : !i && a.includes("filter") && a.includes("load") ? "filter_load" : r !== "sound_pressure" && (i === "dbm" || i === "lqi" || i === "db") ? "signal_quality" : "auto";
}
// src/locale.ts
function Ke(e, t) {
	let n = e?.replaceAll("_", "-") || void 0;
	try {
		return t(n);
	} catch (e) {
		if (!(e instanceof RangeError) || n === void 0) throw e;
		return t();
	}
}
function qe(e, t) {
	return Ke(e, (e) => new Intl.NumberFormat(e, t));
}
function N(e, t) {
	return Ke(e, (e) => new Intl.DateTimeFormat(e, t));
}
// src/scale.ts
var Je = [
	{
		value: 0,
		color: "#3a6ea5"
	},
	{
		value: .5,
		color: "#6fbf73"
	},
	{
		value: 1,
		color: "#f6c85f"
	}
], P = "#999999";
function Ye(e) {
	for (let t of ["min", "max"]) if (e[t] !== void 0 && !Number.isFinite(e[t])) throw Error(`scale.${t} must be a finite number.`);
	if (e.stops === void 0) return e;
	if (!Array.isArray(e.stops)) throw Error("scale.stops must be an array.");
	let t = Array.from(e.stops, (e) => {
		if (!e || typeof e != "object" || Array.isArray(e) || !Number.isFinite(e.value)) throw Error("Each scale.stops entry must have a finite numeric value.");
		let t = L(e.color);
		if (!t) throw Error("Each scale.stops color must be #rgb, #rrggbb or rgb(r, g, b).");
		return {
			...e,
			value: e.value,
			color: t
		};
	});
	return {
		...e,
		stops: t
	};
}
function Xe(e, t) {
	let n = Ye(t), r = e.map((e) => e.value).filter((e) => typeof e == "number" && Number.isFinite(e)), i = r.filter((e) => e !== 0), a = nt(n.ignore_zero === !0 || n.ignore_zero !== !1 && i.length > 0 && r.some((e) => e === 0) && !r.some((e) => e < 0) ? i : r, n.outlier_clip), o = a.min, s = a.max, { min: c, max: l } = $e(n, o, s), u = tt(n.stops?.length ? n.stops : Je, c, l, n.invert ?? !1), d = at(n.sensitivity);
	return {
		min: c,
		max: l,
		unit: n.unit,
		sensitivity: d,
		stops: u,
		clippedLow: r.some((e) => e < c),
		clippedHigh: r.some((e) => e > l)
	};
}
function Ze(e, t) {
	if (e === null || !Number.isFinite(e)) return "#7f7f7f";
	let n = ct(e, t), r = t.stops;
	if (r.length === 0) return P;
	if (r.length === 1) return L(r[0]?.color) ?? P;
	for (let e = 0; e < r.length - 1; e += 1) {
		let t = r[e], i = r[e + 1];
		if (t && i && n >= t.value && n <= i.value) {
			let e = st(n, t.value, i.value);
			return lt(t.color, i.color, e);
		}
	}
	return n < (r[0]?.value ?? t.min) ? L(r[0]?.color) ?? P : L(r.at(-1)?.color) ?? P;
}
function Qe(e, t = 18) {
	let n = Math.max(2, t);
	return Array.from({ length: n }, (t, r) => {
		let i = r / (n - 1);
		return `${Ze(ot(e.min, e.max, i), e)} ${i * 100}%`;
	}).join(", ");
}
function F(e, t, n) {
	if (e === null || !Number.isFinite(e)) return "missing";
	let r = Math.abs(e), i = r >= 100 ? 0 : r >= 10 ? 1 : 2, a = r < .5 * 10 ** -i ? 0 : e, o = qe(n, { maximumFractionDigits: i }).format(a);
	return t.unit ? `${o} ${t.unit}` : o;
}
function $e(e, t, n) {
	let r = typeof e.min == "number", i = typeof e.max == "number", a = r ? e.min : t, o = i ? e.max : n;
	return o > a ? {
		min: a,
		max: o
	} : i ? r ? et(a, !0) : et(o, !1) : et(a, !0);
}
function et(e, t) {
	let n = Math.abs(e) * 2 ** -52 * 4, r = n > 0 && Number.isFinite(n) ? n : 1, i = e + r, a = e - r;
	return t && Number.isFinite(i) && i > e ? {
		min: e,
		max: i
	} : Number.isFinite(a) && a < e ? {
		min: a,
		max: e
	} : Number.isFinite(i) && i > e ? {
		min: e,
		max: i
	} : {
		min: e - 1,
		max: e + 1
	};
}
function tt(e, t, n, r) {
	let i = e.every((e) => e.value >= 0 && e.value <= 1);
	return e.map((e) => {
		if (i) {
			let i = r ? 1 - e.value : e.value;
			return {
				...e,
				value: ot(t, n, i)
			};
		}
		if (!r) return e;
		let a = e.value - t < n - e.value ? n - (e.value - t) : t + (n - e.value);
		return {
			...e,
			value: a
		};
	}).sort((e, t) => e.value - t.value);
}
function nt(e, t) {
	if (e.length === 0) return {
		min: 0,
		max: 1
	};
	let n = [...e].sort((e, t) => e - t), r = rt(t);
	if (!r) return {
		min: n[0] ?? 0,
		max: n[n.length - 1] ?? 1
	};
	let i = it(n, r.low), a = it(n, r.high);
	return a <= i ? {
		min: n[0] ?? 0,
		max: n[n.length - 1] ?? i + 1
	} : {
		min: i,
		max: a
	};
}
function rt(e) {
	if (typeof e == "number") {
		if (!Number.isFinite(e) || e <= 0) return null;
		let t = R(e, 0, 49);
		return {
			low: t,
			high: 100 - t
		};
	}
	if (!Array.isArray(e) || e.length !== 2) return null;
	let t = Number(e[0]), n = Number(e[1]);
	return !Number.isFinite(t) || !Number.isFinite(n) || n <= t ? null : {
		low: R(t, 0, 100),
		high: R(n, 0, 100)
	};
}
function it(e, t) {
	return e.length === 0 ? 0 : e[R(Math.ceil(t / 100 * e.length) - 1, 0, e.length - 1)] ?? e[0] ?? 0;
}
function at(e) {
	return typeof e != "number" || !Number.isFinite(e) || e <= 0 ? 1 : R(e, .1, 5);
}
function ot(e, t, n) {
	if (n === 0) return e;
	if (n === 1) return t;
	let r = t - e;
	return Number.isFinite(r) ? e + n * r : e * (1 - n) + t * n;
}
function st(e, t, n) {
	if (t === n) return 0;
	let r = n - t;
	return Number.isFinite(r) ? (e - t) / r : (e / 2 - t / 2) / (n / 2 - t / 2);
}
function ct(e, t) {
	let n = R(.5 + (st(R(e, t.min, t.max), t.min, t.max) - .5) * t.sensitivity, 0, 1);
	return ot(t.min, t.max, n);
}
function lt(e, t, n) {
	let r = I(e), i = I(t);
	return !r || !i || !Number.isFinite(n) ? P : `rgb(${Math.round(r.r + (i.r - r.r) * n)}, ${Math.round(r.g + (i.g - r.g) * n)}, ${Math.round(r.b + (i.b - r.b) * n)})`;
}
function ut(e) {
	if (typeof e != "string" || !/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(e)) return null;
	let t = e.slice(1), n = t.length === 3 ? t.split("").map((e) => e + e).join("") : t, r = Number.parseInt(n, 16);
	return {
		r: r >> 16,
		g: r >> 8 & 255,
		b: r & 255
	};
}
function I(e) {
	if (typeof e != "string") return null;
	if (e.startsWith("#")) return ut(e);
	let t = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i.exec(e);
	if (!t) return null;
	let n = Number(t[1]), r = Number(t[2]), i = Number(t[3]);
	return n <= 255 && r <= 255 && i <= 255 ? {
		r: n,
		g: r,
		b: i
	} : null;
}
function L(e) {
	let t = I(e);
	return t ? `#${[
		t.r,
		t.g,
		t.b
	].map((e) => e.toString(16).padStart(2, "0")).join("")}` : null;
}
function R(e, t, n) {
	return e < t ? t : e > n ? n : e;
}
// src/types.ts
var dt = "universal-heatmap-card", ft = "Universal Heatmap Card", pt = "0.1.5", mt = [
	"5minute",
	"hour",
	"day",
	"week",
	"month"
], ht = [
	"mean",
	"min",
	"max",
	"last",
	"state",
	"sum",
	"delta",
	"change",
	"count",
	"percent_on",
	"duration_on"
], gt = 2, _t = 8, z = 0, vt = 0, B = [];
function yt(e, t = {}) {
	let n = {
		...t,
		maxConcurrent: xt(t.maxConcurrent)
	};
	return new Promise((t, r) => {
		B.push({
			task: e,
			resolve: t,
			reject: r,
			options: n
		}), St(n.onQueued, n.maxConcurrent), Ct();
	});
}
function bt(e = gt) {
	return Tt(xt(e));
}
function xt(e) {
	return typeof e != "number" || !Number.isFinite(e) ? gt : Math.min(_t, Math.max(1, Math.floor(e)));
}
function St(e, t) {
	try {
		e?.(Tt(t));
	} catch {}
}
function Ct() {
	let e;
	for (; e = B[0];) {
		try {
			if (e.options.isCancelled?.()) throw new DOMException("Heatmap request cancelled.", "AbortError");
		} catch (t) {
			B.shift(), e.reject(t);
			continue;
		}
		if (z >= e.options.maxConcurrent) break;
		B.shift(), wt(e);
	}
}
function wt(e) {
	let t = vt;
	z += 1, St(e.options.onStart, e.options.maxConcurrent), Promise.resolve().then(e.task).then(e.resolve, e.reject).finally(() => {
		t === vt && (--z, Ct());
	});
}
function Tt(e) {
	return {
		active: z,
		queued: B.length,
		maxConcurrent: e
	};
}
// src/config.ts
var Et = 5e3, Dt = 24, Ot = 300, kt = /^(\d{4})-(\d{2})-(\d{2})$/;
function V(e, t) {
	return t !== void 0 && e?.states && Object.hasOwn(e.states, t) ? e.states[t] : void 0;
}
function At(e, t, n = 0) {
	W(e, "config");
	for (let t of [
		"range",
		"bucket",
		"data",
		"missing",
		"scale",
		"layout",
		"navigation",
		"axes",
		"tiles",
		"legend",
		"tooltip"
	]) e[t] !== void 0 && W(e[t], t);
	Pt(e.scale, "scale");
	let r = Ft(e, t);
	if (r.length === 0) throw Error("Universal Heatmap Card requires entity or entities.");
	let i = V(t, ((Number.isInteger(n) && n >= 0 ? r[n] : void 0) ?? r[0])?.entity), a = It(e.scale?.preset, i), o = Be(a), s = {
		interval: U("bucket.interval", e.bucket?.interval, mt) ?? o.bucket.interval,
		value: U("bucket.value", e.bucket?.value, ht) ?? o.bucket.value
	}, c = {
		...o.range,
		...e.range,
		start: Nt("start", e.range?.start),
		end: Nt("end", e.range?.end),
		align: U("range.align", e.range?.align, ["rolling", "day"]) ?? "day"
	};
	G("range.hours", c.hours), G("range.days", c.days), K(c);
	let l = U("navigation.mode", e.navigation?.mode, [
		"tabs",
		"arrows",
		"dropdown",
		"dots"
	]) ?? (r.length > 8 ? "dropdown" : "tabs");
	return {
		title: e.title,
		debug: U("debug", e.debug, H) ?? !1,
		entities: r,
		range: c,
		bucket: s,
		data: {
			provider: U("data.provider", e.data?.provider, [
				"history",
				"auto",
				"statistics"
			]) ?? "auto",
			prefetch: U("data.prefetch", e.data?.prefetch, H) ?? !1,
			max_cells: G("data.max_cells", e.data?.max_cells) ?? Et,
			raw_history_hours: G("data.raw_history_hours", e.data?.raw_history_hours) ?? Dt,
			refresh_interval: jt(e.data?.refresh_interval),
			defer_until_visible: U("data.defer_until_visible", e.data?.defer_until_visible, H) ?? !0,
			max_concurrent_requests: xt(e.data?.max_concurrent_requests)
		},
		missing: { mode: U("missing.mode", e.missing?.mode, [
			"empty",
			"zero",
			"carry_forward"
		]) ?? "empty" },
		scale: {
			...He(o, i),
			...Ye(e.scale ?? {}),
			preset: a
		},
		layout: {
			mode: U("layout.mode", e.layout?.mode, [
				"auto",
				"calendar",
				"day_hour",
				"compact"
			]) ?? "auto",
			bound_to_grid: U("layout.bound_to_grid", e.layout?.bound_to_grid, Mt) ?? "auto"
		},
		navigation: { mode: l },
		axes: {
			show: U("axes.show", e.axes?.show, H) ?? !0,
			x_labels: U("axes.x_labels", e.axes?.x_labels, H) ?? !0,
			y_labels: U("axes.y_labels", e.axes?.y_labels, H) ?? !0,
			show_key: U("axes.show_key", e.axes?.show_key, H) ?? !1
		},
		tiles: {
			show_values: U("tiles.show_values", e.tiles?.show_values, H) ?? !1,
			show_value_toggle: U("tiles.show_value_toggle", e.tiles?.show_value_toggle, H) ?? !1
		},
		legend: { show: U("legend.show", e.legend?.show, H) ?? !0 },
		tooltip: { show: U("tooltip.show", e.tooltip?.show, H) ?? !0 }
	};
}
function jt(e) {
	return typeof e != "number" || !Number.isFinite(e) ? Ot : Math.max(0, e);
}
var H = [!0, !1], Mt = [
	!0,
	!1,
	"auto"
];
function U(e, t, n) {
	if (t === void 0) return;
	let r = n.find((e) => e === t);
	if (r === void 0) throw Error(`${e} must be one of ${n.join(", ")}.`);
	return r;
}
function W(e, t) {
	if (Object.prototype.toString.call(e) !== "[object Object]") throw Error(`${t} must be an object.`);
}
function G(e, t) {
	if (t !== void 0) {
		if (typeof t != "number" || !Number.isFinite(t) || t <= 0) throw Error(`${e} must be a finite positive number.`);
		return t;
	}
}
function Nt(e, t) {
	if (t === void 0 || typeof t == "string" && t.trim() !== "") return t;
	if (t instanceof Date && Number.isFinite(t.getTime())) return t.toISOString();
	throw Error(`range.${e} must be a date string or a valid timestamp.`);
}
function Pt(e, t) {
	U(`${t}.ignore_zero`, e?.ignore_zero, Mt), U(`${t}.invert`, e?.invert, H);
}
function Ft(e, t) {
	if (e.entities !== void 0 && !Array.isArray(e.entities)) throw Error("entities must be an array.");
	return (e.entities?.length ? e.entities : e.entity === void 0 ? [] : [{ entity: e.entity }]).map((n, r) => {
		let i = e.entities?.length ? `entities[${r}]` : "entity";
		typeof n != "string" && W(n, i);
		let a = typeof n == "string" ? { entity: n } : n, o = a.entity;
		if (typeof o != "string" || !/^[a-z0-9_]+\.[a-z0-9_]+$/.test(o)) throw Error(`${i} must be a single domain.object_id entity ID.`);
		a.scale !== void 0 && (W(a.scale, `${i}.scale`), Pt(a.scale, `${i}.scale`));
		let s = V(t, o), c = a.name ?? (s && t?.formatEntityName ? t.formatEntityName(s) : s?.attributes.friendly_name ? String(s.attributes.friendly_name) : a.entity), l = Lt(a.scale, s);
		return {
			...a,
			...l ? { scale: l } : {},
			name: c
		};
	});
}
function It(e, t) {
	return e == null || e === "auto" ? Ge(t) : e;
}
function Lt(e, t) {
	if (!e) return e;
	let n = Ye(e);
	if (!e.preset) return n;
	let r = It(e.preset, t);
	return {
		min: void 0,
		max: void 0,
		unit: void 0,
		stops: void 0,
		...He(Be(r), t),
		...n,
		preset: r
	};
}
function K(e, t = /* @__PURE__ */ new Date()) {
	let n = e.align === "day" && !e.end, r = e.end ? Rt(e.end) : n ? zt(t) : t, i;
	if (e.start) i = Rt(e.start);
	else if (typeof e.hours == "number") i = n ? Vt(r, e.hours) : /* @__PURE__ */ new Date(r.getTime() - e.hours * 60 * 60 * 1e3);
	else {
		let t = typeof e.days == "number" ? e.days : 30;
		i = n ? Bt(r, t) : /* @__PURE__ */ new Date(r.getTime() - t * 24 * 60 * 60 * 1e3);
	}
	if (Number.isNaN(i.getTime()) || Number.isNaN(r.getTime())) throw Error("Universal Heatmap Card has an invalid range date.");
	if (i >= r) throw Error("Universal Heatmap Card range start must be before end.");
	return {
		start: i,
		end: r
	};
}
function Rt(e) {
	let t = kt.exec(e);
	if (!t) return new Date(e);
	let [, n = "0", r = "1", i = "1"] = t, a = Number(n), o = Number(r) - 1, s = Number(i), c = /* @__PURE__ */ new Date(0);
	return c.setFullYear(a, o, s), c.setHours(0, 0, 0, 0), c.getFullYear() !== a || c.getMonth() !== o || c.getDate() !== s ? /* @__PURE__ */ new Date(NaN) : c;
}
function zt(e) {
	let t = new Date(e);
	return t.setHours(0, 0, 0, 0), t.setDate(t.getDate() + 1), t;
}
function Bt(e, t) {
	let n = new Date(e), r = Math.trunc(t);
	return n.setDate(n.getDate() - r), Vt(n, (t - r) * 24);
}
function Vt(e, t) {
	let n = Math.trunc(t), r = new Date(e);
	return r.setHours(r.getHours() - n), /* @__PURE__ */ new Date(r.getTime() - (t - n) * 60 * 60 * 1e3);
}
function Ht(e, t = /* @__PURE__ */ new Date()) {
	let n = K(e.range, t), r = (n.end.getTime() - n.start.getTime()) / 36e5;
	switch (e.bucket.interval) {
		case "5minute": return Math.ceil(r * 12);
		case "hour": return Math.ceil(r);
		case "day": return Math.ceil(r / 24);
		case "week": return Math.ceil(r / 168);
		case "month": return Math.ceil(r / 720);
		default: return Math.ceil(r / 24);
	}
}
// src/cell-values.ts
function Ut(e) {
	return !Number.isFinite(e) || e < 9 ? 0 : e < 14 ? Math.max(6, Math.min(8, Math.floor(e * .72))) : Math.max(9, Math.min(13, Math.floor(e * .48)));
}
function Wt(e, t) {
	return !Number.isFinite(t) || t < 18 ? 0 : e < 1 ? 2 : +(e < 20);
}
// src/data/buckets.ts
var Gt = 36e5, Kt = [
	"mean",
	"min",
	"max",
	"last",
	"state",
	"sum",
	"delta",
	"change",
	"count"
];
function qt(e) {
	return e;
}
function Jt(e) {
	return e === "last" ? "state" : e === "sum" ? "change" : [
		"mean",
		"min",
		"max",
		"state",
		"change"
	].includes(e) ? e : null;
}
function q(e, t, n) {
	if (e >= 0 && e < 100) {
		let r = new Date(2e3, 0, 1);
		return r.setFullYear(e, t, n), r;
	}
	return new Date(e, t, n);
}
function Yt(e, t) {
	if (t === "hour" || t === "5minute") {
		let n = t === "hour" ? e.getMinutes() : e.getMinutes() % 5;
		return /* @__PURE__ */ new Date(e.getTime() - n * 6e4 - e.getSeconds() * 1e3 - e.getMilliseconds());
	}
	let n = e.getFullYear(), r = e.getMonth(), i = e.getDate();
	switch (t) {
		case "day": return q(n, r, i);
		case "week": return q(n, r, i - (e.getDay() + 6) % 7);
		case "month": return q(n, r, 1);
		default: throw Error("Unsupported bucket.interval.");
	}
}
function Xt(e, t) {
	switch (t) {
		case "5minute": return new Date(e.getTime() + 3e5);
		case "hour": return new Date(e.getTime() + Gt);
		case "day": return q(e.getFullYear(), e.getMonth(), e.getDate() + 1);
		case "week": return q(e.getFullYear(), e.getMonth(), e.getDate() + 7);
		case "month": return q(e.getFullYear(), e.getMonth() + 1, 1);
		default: throw Error("Unsupported bucket.interval.");
	}
}
function Zt(e, t, n = Infinity) {
	let r = [], i = Yt(e.start, t);
	for (; i < e.end;) {
		let a = Xt(i, t);
		if (!Number.isFinite(a.getTime()) || a.getTime() <= i.getTime()) throw Error("Bucket windows must advance to a later date.");
		if (a > e.start) {
			if (r.length + 1 > n) return null;
			let o = new Date(i);
			if (r.length === 0 && t === "hour" && i.getTimezoneOffset() > e.start.getTimezoneOffset()) {
				let t = new Date(i.getTime() + (i.getTimezoneOffset() - e.start.getTimezoneOffset()) * 6e4);
				t.getTime() <= e.start.getTime() && t.getTime() < a.getTime() && (o = t);
			}
			r.push({
				start: o,
				end: new Date(a)
			});
		}
		i = a;
	}
	return r;
}
function J(e, t) {
	return e.map((e) => ({
		...e,
		value: null,
		quality: "missing",
		source: t
	}));
}
function Qt(e, t, n, r, i = Date.now()) {
	let a = Jt(n), o = J(e, "statistics");
	if (!a) return Y(o, r, i);
	for (let n of t) {
		if (n.start == null || n.start === "") continue;
		let t = new Date(n.start);
		if (Number.isNaN(t.getTime())) continue;
		let r = n[a];
		if (typeof r != "number" || !Number.isFinite(r)) continue;
		let i = o[nn(e, t)];
		i && (i.value = r, i.quality = "ok");
	}
	return Y(o, r, i);
}
function $t(e, t, n, r, i = Date.now()) {
	let a = e.map(() => []), o = n === "delta" || n === "change", s = e[0]?.start.getTime(), c;
	for (let n of t) {
		if (typeof n.state != "string" || n.state.trim() === "") continue;
		let t = Number(n.state);
		if (!Number.isFinite(t)) continue;
		let r = n.last_changed || n.last_updated;
		if (!r) continue;
		let i = new Date(r).getTime();
		if (!Number.isFinite(i)) continue;
		let l = rn(e, i);
		l >= 0 ? a[l]?.push({
			at: i,
			value: t
		}) : o && s !== void 0 && i < s && (!c || i >= c.at) && (c = {
			at: i,
			value: t
		});
	}
	let l = c?.value;
	return Y(e.map((e, t) => {
		let r = a[t] ?? [], i;
		if (o && r.length > 0) {
			r.sort((e, t) => e.at - t.at);
			let e = r[r.length - 1].value;
			i = tn(e - (l ?? r[0].value)), l = e;
		} else i = en(r, n);
		return {
			...e,
			value: i,
			quality: i === null ? "missing" : "ok",
			source: "history"
		};
	}), r, i);
}
function Y(e, t, n = Date.now()) {
	if (t === "empty") return e;
	let r = null;
	return e.map((e) => e.value === null ? e.start.getTime() >= n ? e : t === "zero" ? {
		...e,
		value: 0,
		quality: "ok"
	} : t === "carry_forward" && r !== null ? {
		...e,
		value: r,
		quality: "carried"
	} : e : (r = e.value, e));
}
function en(e, t) {
	if (e.length === 0) return null;
	switch (t) {
		case "min":
		case "max": {
			let n = t === "min" ? Math.min : Math.max, r = e[0].value;
			for (let t of e) r = n(r, t.value);
			return r;
		}
		case "last":
		case "state": return e.reduce((e, t) => t.at >= e.at ? t : e).value;
		case "sum": return tn(e.reduce((e, t) => e + t.value, 0));
		case "count": return e.length;
		case "mean": return tn(e.reduce((e, t) => e + t.value, 0) / e.length);
		default: return null;
	}
}
function tn(e) {
	return Number.isFinite(e) ? e : null;
}
function nn(e, t) {
	return rn(e, t.getTime());
}
function rn(e, t) {
	let n = 0, r = e.length - 1;
	for (; n <= r;) {
		let i = Math.floor((n + r) / 2), a = e[i];
		if (!a) return -1;
		if (t < a.start.getTime()) r = i - 1;
		else if (t >= a.end.getTime()) n = i + 1;
		else return i;
	}
	return -1;
}
// src/data/provider.ts
var an = class extends Error {};
async function on(e, t, n) {
	let r = Date.now(), i = new Date(r), a = t.data.max_cells, o = K(t.range, i), s = Ht(t, i) > a ? null : Zt(o, t.bucket.interval, a);
	if (s === null) return {
		source: "current",
		buckets: [],
		warning: `This heatmap exceeds data.max_cells (${a}). Reduce the range or raise the cell limit.`
	};
	let c = t.data.provider, l = Jt(t.bucket.value) !== null, u;
	if ((c === "auto" || c === "statistics") && l) try {
		let i = await sn(e, t, n, s, o);
		if (i.some((e) => e.value !== null) || c === "statistics") return {
			source: "statistics",
			buckets: Y(i, t.missing.mode, r)
		};
		u = `No ${t.bucket.value} statistics were available for ${n.entity}.`;
	} catch (e) {
		let t = e instanceof an ? e.message : "Statistics query failed.";
		if (c === "statistics") return {
			source: "statistics",
			buckets: J(s, "statistics"),
			warning: t
		};
		u = t;
	}
	if ((c === "auto" || c === "history") && Kt.includes(t.bucket.value)) {
		let i = await cn(e, t, n, s, o, r);
		return u ? {
			...i,
			warning: i.warning ? `${u} ${i.warning}` : `${u} Showing raw history instead.`
		} : i;
	}
	return {
		source: "current",
		buckets: J(s, "current"),
		warning: "No supported data provider is available for this bucket value yet."
	};
}
async function sn(e, t, n, r, i) {
	let a = Jt(t.bucket.value);
	if (!a) return J(r, "statistics");
	let o = await e.callWS({
		type: "recorder/statistics_during_period",
		start_time: (r[0]?.start ?? i.start).toISOString(),
		end_time: i.end.toISOString(),
		statistic_ids: [n.entity],
		period: qt(t.bucket.interval),
		types: [a]
	});
	if (!o || typeof o != "object" || Array.isArray(o)) throw new an("Invalid statistics response.");
	let s = Object.hasOwn(o, n.entity) ? o[n.entity] : [];
	if (!Array.isArray(s)) throw new an("Invalid statistics response.");
	return Qt(r, s, t.bucket.value, "empty");
}
async function cn(e, t, n, r, i, a) {
	let o = (i.end.getTime() - i.start.getTime()) / 36e5;
	if (!e.callApi) return {
		source: "history",
		buckets: J(r, "history"),
		warning: "This Home Assistant object does not expose callApi for history fallback."
	};
	if (o > t.data.raw_history_hours) return {
		source: "history",
		buckets: J(r, "history"),
		warning: `This window spans ${o} elapsed hours, over data.raw_history_hours (${t.data.raw_history_hours}). Use recorder statistics, reduce the range, or explicitly raise the cap.`
	};
	try {
		let o = new URLSearchParams({
			end_time: i.end.toISOString(),
			filter_entity_id: n.entity
		}), s = await e.callApi("GET", `history/period/${i.start.toISOString()}?${o.toString()}&minimal_response&no_attributes`);
		return !Array.isArray(s) || !s.every(Array.isArray) ? {
			source: "history",
			buckets: J(r, "history"),
			warning: "Invalid history response."
		} : {
			source: "history",
			buckets: $t(r, s.flat(), t.bucket.value, t.missing.mode, a)
		};
	} catch {
		return {
			source: "history",
			buckets: J(r, "history"),
			warning: "History fallback failed."
		};
	}
}
// src/debug.ts
var ln = "universal-heatmap-card:debug";
function un(e) {
	if (e?.debug === !0) return !0;
	if (e?.debug === !1 || typeof window > "u") return !1;
	try {
		let e = window.localStorage?.getItem(ln);
		return e === "1" || e === "true";
	} catch {
		return !1;
	}
}
function X() {
	return globalThis.performance?.now?.() ?? Date.now();
}
function Z(e) {
	return Math.round(e * 10) / 10;
}
function Q(e, t, n) {
	e && (n ? console.debug(`[Universal Heatmap Card] ${t}`, n) : console.debug(`[Universal Heatmap Card] ${t}`));
}
// src/editor-form.ts
function dn() {
	let e = [{
		value: "day",
		label: "Fixed days, 00:00-23:59"
	}, {
		value: "rolling",
		label: "Rolling window"
	}], t = [
		"auto",
		"temperature",
		"power",
		"energy_delta",
		"humidity",
		"percent_health",
		"percent_utilization",
		"filter_dp",
		"filter_life",
		"filter_load",
		"battery",
		"signal_quality"
	];
	return {
		schema: [
			{
				name: "title",
				selector: { text: {} }
			},
			{
				name: "entities",
				required: !0,
				selector: { entity: {
					domain: "sensor",
					multiple: !0,
					reorder: !0
				} }
			},
			{
				name: "debug",
				selector: { boolean: {} }
			},
			{
				type: "expandable",
				name: "range",
				title: "Range",
				schema: [
					{
						name: "hours",
						selector: { number: {
							min: 1,
							max: 720,
							mode: "box"
						} }
					},
					{
						name: "days",
						selector: { number: {
							min: 1,
							max: 365,
							mode: "box"
						} }
					},
					{
						name: "align",
						selector: { select: { options: e } }
					}
				]
			},
			{
				type: "expandable",
				name: "bucket",
				title: "Bucket",
				schema: [{
					name: "interval",
					selector: { select: { options: [...mt] } }
				}, {
					name: "value",
					selector: { select: { options: [...Kt] } }
				}]
			},
			{
				type: "expandable",
				name: "scale",
				title: "Scale",
				schema: [
					{
						name: "preset",
						selector: { select: { options: t } }
					},
					{
						name: "min",
						selector: { number: { mode: "box" } }
					},
					{
						name: "max",
						selector: { number: { mode: "box" } }
					},
					{
						name: "unit",
						selector: { text: {} }
					},
					{
						name: "sensitivity",
						selector: { number: {
							min: .2,
							max: 4,
							step: .1,
							mode: "slider"
						} }
					},
					{
						name: "outlier_clip",
						selector: { number: {
							min: 0,
							max: 20,
							step: .5,
							mode: "box"
						} }
					}
				]
			},
			{
				type: "expandable",
				name: "tiles",
				title: "Tiles",
				schema: [{
					name: "show_values",
					selector: { boolean: {} }
				}, {
					name: "show_value_toggle",
					selector: { boolean: {} }
				}]
			},
			{
				type: "expandable",
				name: "data",
				title: "Data",
				schema: [
					{
						name: "provider",
						selector: { select: { options: [
							"auto",
							"statistics",
							"history"
						] } }
					},
					{
						name: "refresh_interval",
						selector: { number: {
							min: 0,
							max: 86400,
							mode: "box"
						} }
					},
					{
						name: "defer_until_visible",
						selector: { boolean: {} }
					},
					{
						name: "max_concurrent_requests",
						selector: { number: {
							min: 1,
							max: 8,
							mode: "box"
						} }
					},
					{
						name: "max_cells",
						selector: { number: {
							min: 1,
							max: 5e4,
							mode: "box"
						} }
					}
				]
			}
		],
		computeLabel: (e) => {
			let t = {
				title: "Title",
				entities: "Entities",
				debug: "Debug logging",
				hours: "Hours",
				days: "Days",
				refresh_interval: "Refresh interval",
				defer_until_visible: "Load when visible",
				max_concurrent_requests: "Concurrent recorder requests",
				max_cells: "Maximum cells",
				interval: "Interval",
				value: "Value",
				provider: "Provider",
				preset: "Scale preset",
				min: "Minimum value",
				max: "Maximum value",
				unit: "Display unit",
				sensitivity: "Scale tuning",
				outlier_clip: "Outlier clip",
				show_values: "Show values in cells",
				show_value_toggle: "Show value toggle on card",
				align: "Alignment"
			};
			return e.name && Object.hasOwn(t, e.name) ? t[e.name] : void 0;
		},
		computeHelper: (e) => {
			let t = {
				entities: "Choose one or more numeric sensor entities. Existing YAML names and per-entity options are preserved for unchanged entities.",
				debug: "Writes cache and timing details to the browser console. Leave off unless diagnosing.",
				title: "Optional card title. Leave blank to use the active entity name.",
				hours: "Optional rolling or fixed-hour window. Usually leave empty when using days.",
				days: "Number of days to show. Hourly fixed-day heatmaps use full local days.",
				align: "Fixed days align to local midnight and render stable 00:00-23:59 columns. Rolling ends at the current time.",
				interval: "Bucket width for the heatmap cells.",
				value: "Recorder statistic or history value to aggregate into each bucket.",
				provider: "Auto prefers recorder statistics and falls back to capped raw history when needed.",
				preset: "Unit-aware color and bucket defaults. Auto infers from device class, unit, and entity name.",
				min: "Optional fixed lower scale bound. Leave empty to auto-range from observed bucket values.",
				max: "Optional fixed upper scale bound. Leave empty to auto-range from observed bucket values.",
				unit: "Optional label suffix for summary and legend values.",
				show_values: "Draw compact bucket values inside each tile. Off by default; works best when the card has enough width for larger cells.",
				show_value_toggle: "Adds a compact 123 button beside the current value chip so values can be toggled without opening edit mode.",
				refresh_interval: "Minimum seconds between recorder refreshes during Home Assistant updates. Set to 0 to cache until the card config changes.",
				defer_until_visible: "Keeps off-screen cards from asking recorder for history until they scroll near the viewport.",
				max_concurrent_requests: "Shared browser-side limit for recorder/history requests from this card type. Default is 2.",
				sensitivity: "Higher values exaggerate close differences; lower values soften peaky data.",
				outlier_clip: "Percentile trim for auto-range scaling. Leave empty for full observed range."
			};
			return e.name && Object.hasOwn(t, e.name) ? t[e.name] : void 0;
		}
	};
}
function fn(e) {
	return pn(e).map((e) => typeof e == "string" ? e : e.entity).filter((e) => typeof e == "string" && e.length > 0);
}
function pn(e) {
	return (e.entities?.length ? e.entities : e.entity ? [e.entity] : []).map((e) => typeof e == "string" ? e : { ...e });
}
function mn(e, t) {
	let n = /* @__PURE__ */ new Map();
	for (let t of pn(e)) {
		let e = typeof t == "string" ? t : t.entity;
		e && n.set(e, typeof t == "string" ? t : { ...t });
	}
	return t.map((e) => n.get(e) ?? e);
}
function hn(e, t, n) {
	let r = fn(e), i = n.trim(), a = mn(e, r).map((e) => {
		let n = typeof e == "string" ? e : e.entity;
		if (n !== t) return e;
		let r = typeof e == "string" ? { entity: n } : { ...e };
		return i ? r.name = i : delete r.name, Object.keys(r).length === 1 ? n : r;
	}), o = {
		...e,
		entities: a
	};
	return delete o.entity, o;
}
var gn = 12, _n = 560, vn = 3, yn = 2, bn = 22, xn = 28, Sn = 58, Cn = 120, wn = 18, Tn = 864e5, En = 36e5, Dn = 5e4;
function On(e, t, n = $(t, Math.max(1, e.length))) {
	let r = Jn(n), i = [];
	if (t === "day" || t === "month") {
		let n = -1, a = -1, o = NaN;
		return e.forEach((e, s) => {
			let c = e.start;
			if (!Number.isFinite(c.getTime())) return;
			let l = t === "day" ? (c.getDay() + 6) % 7 : c.getMonth(), u = Math.min(r - 1, Math.max(0, l)), d = c.getFullYear();
			(t === "day" ? n < 0 || u <= a : n < 0 || d !== o) && (n += 1), a = u, o = d, i.push({
				index: s,
				row: n,
				col: u,
				slot: 0,
				slots: 1
			});
		}), {
			rows: Math.max(1, n + 1),
			cols: r,
			cells: i
		};
	}
	if (t !== "hour") {
		let n = /* @__PURE__ */ new Map();
		return e.forEach(({ start: e }, a) => {
			let o = {
				index: a,
				row: Math.floor(a / r),
				col: a % r,
				slot: 0,
				slots: 1
			};
			if (t === "5minute") {
				let t = e.getTime() - e.getTimezoneOffset() * 6e4, r = n.get(t);
				r ? (r.repeatedLocalStart = !0, o.repeatedLocalStart = !0) : n.set(t, o);
			}
			i.push(o);
		}), {
			rows: Math.max(1, Math.ceil(e.length / r)),
			cols: r,
			cells: i
		};
	}
	let a = /* @__PURE__ */ new Map(), o = -1, s = "";
	e.forEach((e, t) => {
		let n = e.start;
		if (!Number.isFinite(n.getTime())) return;
		let c = `${n.getFullYear()}-${n.getMonth()}-${n.getDate()}`;
		c !== s && (s = c, o += 1);
		let l = Math.min(r - 1, Math.max(0, n.getHours())), u = o * r + l, d = a.get(u) ?? 0;
		a.set(u, d + 1), i.push({
			index: t,
			row: o,
			col: l,
			slot: d,
			slots: 1
		});
	});
	for (let e of i) e.slots = a.get(e.row * r + e.col) ?? 1;
	return {
		rows: Math.max(1, o + 1),
		cols: r,
		cells: i
	};
}
function kn(e) {
	let t = -e.getTimezoneOffset();
	if (!Number.isFinite(t)) return "";
	let n = t < 0 ? "-" : "+", r = Math.abs(t);
	return `UTC${n}${String(Math.floor(r / 60)).padStart(2, "0")}:${String(r % 60).padStart(2, "0")}`;
}
function An(e) {
	let t = Jn(e);
	return t * 56 + Math.max(0, t - 1) * 8;
}
function jn(e) {
	return !Number.isFinite(e) || e <= 0 ? 4 : Math.ceil((e + 8) / 64);
}
function Mn(e, t = {}, n = /* @__PURE__ */ new Date()) {
	return Yn(jn(Pn(e, t, n)), 4, gn);
}
function Nn(e, t = {}, n = /* @__PURE__ */ new Date()) {
	return Math.max(1, Math.ceil(Pn(e, t, n) / 50));
}
function Pn(e, t = {}, n = /* @__PURE__ */ new Date()) {
	let r = t.emptyGrid ? 0 : In(e, _n, n);
	return Fn(e, t) + r;
}
function Fn(e, t = {}) {
	let n = 58;
	return n += 16, e.entities.length > 1 && (n += qn(e)), (t.loading || t.warning || t.error) && (n += 33), t.emptyGrid || (e.axes.show_key && (n += 24), n += 25, e.legend.show && (n += 25)), n;
}
function In(e, t = _n, n = /* @__PURE__ */ new Date()) {
	if (Ht(e, n) > e.data.max_cells) return 0;
	let { rows: r, cols: i } = zn(e, n), { cell: a, gap: o } = Rn({
		width: t,
		cols: i,
		interval: e.bucket.interval,
		labelWidth: e.axes.show && e.axes.y_labels ? Gn(e.bucket.interval) : 0,
		reserveValues: e.tiles.show_values || e.tiles.show_value_toggle
	});
	return (e.axes.show && e.axes.x_labels ? wn : 0) + r * a + Math.max(0, r - 1) * o;
}
function Ln(e) {
	return Math.max(48, Jn(e));
}
function Rn(e) {
	let { interval: t } = e, n = Jn(e.cols), r = Number.isFinite(e.labelWidth) ? Math.max(0, e.labelWidth) : 0, i = Ln(e.width), a = Math.floor(Math.max(0, i - r) / n), o = Math.min(Kn(t), Math.floor(a / 3), Math.floor(Math.max(0, i - n) / Math.max(1, n - 1))), s = Math.max(0, n - 1) * o, c = Math.min(r, Math.max(0, i - n - s)), l = e.reserveValues ? xn : bn;
	return {
		width: i,
		cell: Math.max(1, Math.min(l, Math.floor((i - c - s) / n))),
		gap: o,
		labelWidth: c
	};
}
function zn(e, t) {
	let n = K(e.range, t), r = e.bucket.interval, i = $(r, 1);
	switch (r) {
		case "hour": return {
			rows: Hn(n),
			cols: i
		};
		case "day": return {
			rows: Bn(n),
			cols: i
		};
		case "month": return {
			rows: Vn(n),
			cols: i
		};
		case "week": {
			let e = Bn(n), t = $(r, e);
			return {
				rows: Math.ceil(e / t),
				cols: t
			};
		}
		case "5minute": {
			let e = 3e5, t = (n.start.getTime() - Yt(n.start, r).getTime()) % e, a = Math.ceil((n.end.getTime() - n.start.getTime() + t) / e);
			return {
				rows: Math.ceil(a / i),
				cols: i
			};
		}
		default: {
			let n = Math.max(1, Ht(e, t)), i = $(r, n);
			return {
				rows: Math.ceil(n / i),
				cols: i
			};
		}
	}
}
function Bn(e) {
	if (!(e.start < e.end)) return 1;
	let t = Un(e.start), n = Un(/* @__PURE__ */ new Date(e.end.getTime() - 1)), r = Wn(t), i = Wn(n);
	return Math.max(1, Math.floor((i - r) / (7 * Tn)) + 1);
}
function Vn(e) {
	if (!(e.start < e.end)) return 1;
	let t = e.start.getFullYear(), n = (/* @__PURE__ */ new Date(e.end.getTime() - 1)).getFullYear();
	return Math.max(1, n - t + 1);
}
function Hn(e) {
	let t = e.start, n = /* @__PURE__ */ new Date(e.end.getTime() - 1), r = Un(t), i = Un(n), a = Math.max(1, Math.floor((i - r) / Tn) + 1);
	if (Math.ceil((e.end.getTime() - e.start.getTime()) / En) + 1 > Dn) return a;
	let o = new Date(e.start);
	o.setMilliseconds(0), o.setSeconds(0), o.setMinutes(0);
	let s = "", c = 0;
	for (; o < e.end;) {
		let t = o.getTime() + En;
		if (t > e.start.getTime()) {
			let e = `${o.getFullYear()}-${o.getMonth()}-${o.getDate()}`;
			e !== s && (s = e, c += 1);
		}
		o.setTime(t);
	}
	return Math.max(1, c);
}
function Un(e) {
	let t = /* @__PURE__ */ new Date(0);
	return t.setUTCFullYear(e.getFullYear(), e.getMonth(), e.getDate()), t.setUTCHours(0, 0, 0, 0), t.getTime();
}
function Wn(e) {
	return e - (new Date(e).getUTCDay() + 6) % 7 * Tn;
}
function Gn(e) {
	return e === "5minute" ? Cn : Sn;
}
function Kn(e) {
	return e === "5minute" ? yn : vn;
}
function qn(e) {
	switch (e.navigation.mode) {
		case "dots": return 24;
		case "tabs": {
			let t = Math.max(1, Math.ceil(e.entities.length / 3));
			return t * 32 + Math.max(0, t - 1) * 8 + 10;
		}
		default: return 42;
	}
}
function $(e, t) {
	return e === "hour" ? 24 : e === "5minute" ? 48 : e === "day" ? 7 : e === "month" ? 12 : !Number.isFinite(t) || t <= 0 ? 1 : Math.min(12, Math.ceil(Math.sqrt(t * 1.8)));
}
function Jn(e) {
	return Number.isFinite(e) ? Math.max(1, Math.floor(e)) : 1;
}
function Yn(e, t, n) {
	return Math.max(t, Math.min(n, e));
}
// src/time-labels.ts
function Xn(e, t, n) {
	return Number.isNaN(e.getTime()) ? "" : N(n, {
		calendar: "gregory",
		month: "short",
		day: t === "month" ? void 0 : "numeric",
		year: t === "month" ? "numeric" : void 0,
		hour: t === "hour" || t === "5minute" ? "numeric" : void 0,
		minute: t === "5minute" ? "2-digit" : void 0
	}).format(e);
}
function Zn(e, t, n) {
	return Number.isNaN(e.getTime()) ? "" : N(n, {
		...t === "month" ? { year: "2-digit" } : t === "5minute" ? {
			month: "short",
			day: "numeric",
			hour: "numeric",
			minute: "2-digit"
		} : {
			month: "short",
			day: "numeric"
		},
		calendar: "gregory"
	}).format(e);
}
function Qn(e) {
	switch (e) {
		case "5minute": return {
			x: "elapsed time within each 4-hour row",
			y: "local date and row start time"
		};
		case "hour": return {
			x: "time of day",
			y: "date"
		};
		case "day": return {
			x: "day of week",
			y: "week row"
		};
		case "week": return {
			x: "week",
			y: "period row"
		};
		case "month": return {
			x: "month",
			y: "period row"
		};
		default: return {
			x: "bucket",
			y: "row"
		};
	}
}
function $n() {
	let e = [
		0,
		12,
		24,
		36,
		47
	];
	return e.map((t, n) => ({
		col: t,
		label: nr(t * 5),
		align: n === 0 ? "left" : n === e.length - 1 ? "right" : "center"
	}));
}
function er(e) {
	let t = N(e, { weekday: "short" });
	return Array.from({ length: 7 }, (e, n) => ({
		col: n,
		label: t.format(new Date(2024, 0, 1 + n)),
		align: "center"
	}));
}
function tr(e) {
	let t = N(e, {
		month: "short",
		calendar: "gregory"
	}), n = [
		0,
		3,
		6,
		9,
		11
	];
	return n.map((e, r) => ({
		col: e,
		label: t.format(new Date(2024, e, 1)),
		align: r === 0 ? "left" : r === n.length - 1 ? "right" : "center"
	}));
}
function nr(e) {
	if (e === 0) return "0h";
	let t = Math.floor(e / 60), n = e % 60;
	return `+${t}h${n === 0 ? "" : `${n}m`}`;
}
// src/card.ts
var rr = `${dt}-editor`, ir = 64, ar = 6e4, or = 16384, sr = 16777216, cr = 220, lr = class extends Error {
	constructor() {
		super("Stale heatmap load skipped.");
	}
}, ur = class extends j {
	constructor(...e) {
		super(...e), this._activeIndex = 0, this._buckets = [], this._loading = !1, this._cache = /* @__PURE__ */ new Map(), this._warningBackoff = /* @__PURE__ */ new Map(), this._debug = !1, this._disconnected = !1, this._deferredLoadPending = !1, this._visibleForLoad = globalThis.IntersectionObserver === void 0, this._loadSeq = 0, this._drawPendingForWidth = !1, this._cellFormatCache = /* @__PURE__ */ new Map();
	}
	static {
		this.properties = {
			hass: { attribute: !1 },
			_activeIndex: { state: !0 },
			_buckets: { state: !0 },
			_error: { state: !0 },
			_loading: { state: !0 },
			_normalized: { state: !0 },
			_tileValuesOverride: { state: !0 },
			_tooltip: { state: !0 },
			_warning: { state: !0 }
		};
	}
	setConfig(e) {
		let t = At(e, this.hass, this._activeIndex), n = this._normalized?.entities[this._activeIndex]?.entity, r = this._resolveActiveIndex(t, n);
		r !== this._activeIndex && (t = At(e, this.hass, r)), this._config = e, this._normalized = t, this._activeIndex = r, this._debug = un(e), this._cache.clear(), this._warningBackoff.clear(), this._inFlightKey = void 0, this._loadSeq += 1, this._tileValuesOverride = void 0, this._tooltip = void 0, Q(this._debug, "config applied", {
			entityCount: this._normalized.entities.length,
			bucket: this._normalized.bucket,
			range: this._normalized.range,
			boundToGrid: this._normalized.layout.bound_to_grid,
			refreshInterval: this._normalized.data.refresh_interval,
			deferUntilVisible: this._normalized.data.defer_until_visible,
			maxConcurrentRequests: this._normalized.data.max_concurrent_requests
		}), this.hass && this._requestActiveSeriesLoad();
	}
	getCardSize() {
		return this._estimatedMasonryRows();
	}
	getGridOptions() {
		let e = this._config?.grid_options?.rows, t = this._config?.grid_options?.columns, n = typeof e == "number" && Number.isFinite(e) ? Math.max(1, Math.floor(e)) : this._estimatedGridRows(), r = typeof t == "number" && Number.isFinite(t) ? Math.max(1, Math.floor(t)) : 12, i = this._config?.grid_options?.min_rows, a = this._config?.grid_options?.min_columns;
		return {
			rows: n,
			columns: r,
			min_rows: typeof i == "number" && Number.isFinite(i) ? Math.max(1, Math.min(Math.floor(i), n)) : Math.min(4, n),
			min_columns: typeof a == "number" && Number.isFinite(a) ? Math.max(1, Math.min(Math.floor(a), r)) : Math.min(6, r)
		};
	}
	connectedCallback() {
		super.connectedCallback(), this._disconnected = !1, this._setupVisibilityObserver(), this._setupResizeObserver(), this._requestActiveSeriesLoad();
	}
	disconnectedCallback() {
		this._disconnected = !0, this._loadSeq += 1, this._inFlightKey = void 0, this._loading = !1, this._deferredLoadPending = !1, this._visibleForLoad = !1, this._visibilityObserver?.disconnect(), this._visibilityObserver = void 0, this._resizeObserver?.disconnect(), this._resizeObserver = void 0, super.disconnectedCallback();
	}
	static getStubConfig() {
		return {
			entity: "sensor.example_temperature",
			range: { days: 30 },
			bucket: {
				interval: "day",
				value: "mean"
			},
			scale: { preset: "temperature" }
		};
	}
	static getConfigElement() {
		return document.createElement(rr);
	}
	static getConfigForm() {
		return dn();
	}
	updated(e) {
		this._config && (e.has("hass") || e.has("_activeIndex")) && (this._normalized = At(this._config, this.hass, this._activeIndex), this._requestActiveSeriesLoad()), (e.has("_buckets") || e.has("_loading") || e.has("_tileValuesOverride") || e.has("_warning") || e.has("hass") && this._lastDrawnLocale !== void 0 && this._lastDrawnLocale !== (this.hass?.locale?.language ?? "")) && this.updateComplete.then(() => this._drawHeatmap());
	}
	render() {
		if (!this._normalized) return T`<ha-card><div class="empty">Configure ${ft}</div></ha-card>`;
		let e = this._normalized.entities[this._activeIndex], t = V(this.hass, e?.entity), n = this._normalized.title ?? e?.name ?? "Universal Heatmap Card", r = this._shouldBoundToGrid() ? "grid-bound" : "", i = this._hasEmptyWarning();
		return T`
      <ha-card class=${r}>
        <div class="header">
          <div>
            <div class="title">${n}</div>
            ${e ? T`<div class="subtitle">${e.entity}</div>` : D}
          </div>
          <div class="header-actions">
            ${this._normalized.tiles.show_value_toggle ? T`
                  <button
                    type="button"
                    class=${`tile-value-toggle ${this._showTileValues() ? "active" : ""}`}
                    title="Toggle cell values"
                    aria-label="Toggle cell values"
                    aria-pressed=${this._showTileValues() ? "true" : "false"}
                    @click=${this._toggleTileValues}
                  >
                    123
                  </button>
                ` : D}
            ${t ? T`<div class="state-chip">${this._formatEntityState(t)}</div>` : D}
          </div>
        </div>

        ${this._renderNavigation()}

        <div class="body">
          ${this._loading ? T`<div class="status" role="status">Loading heatmap...</div>` : D}
          ${this._error ? T`<div class="status error" role="alert" title=${this._error}>${this._error}</div>` : D}
          ${this._warning ? T`<div class="status warning" ?data-empty-grid=${i} role="status" title=${this._warning}>${this._warning}</div>` : D}
          ${!i && this._normalized.axes.show_key ? this._renderAxisKey() : D}
          <div class="canvas-wrap" ?hidden=${i}>
            <div class="canvas-clip">
              <canvas
                role="img"
                tabindex="0"
                aria-label=${this._heatmapDescription(n)}
                @mousemove=${this._handleCanvasMove}
                @mouseleave=${this._clearTooltip}
                @keydown=${this._handleCanvasKeyDown}
                @click=${this._handleCanvasClick}
              ></canvas>
            </div>
            ${this._tooltip && this._normalized.tooltip.show ? T`<div
                  class="tooltip"
                  style=${`left:${this._tooltip.x}px;top:${this._tooltip.y}px`}
                >
                  ${this._tooltip.label}
                </div>` : D}
          </div>
          ${this._renderSummary()}
          ${this._normalized.legend.show && this._scale ? this._renderLegend() : D}
        </div>
      </ha-card>
    `;
	}
	_renderNavigation() {
		let e = this._normalized;
		if (!e || e.entities.length <= 1) return D;
		if (e.navigation.mode === "dropdown") return T`
        <div class="nav">
          <select aria-label="Select entity" .value=${String(this._activeIndex)} @change=${this._handleSelectChange}>
            ${e.entities.map((e, t) => T`
                <option value=${t} ?selected=${t === this._activeIndex}>
                  ${e.name}
                </option>
              `)}
          </select>
        </div>
      `;
		if (e.navigation.mode === "arrows") {
			let t = e.entities[this._activeIndex];
			return T`
        <div class="nav arrows">
          <button type="button" @click=${this._previousEntity} aria-label="Previous entity">
            ‹
          </button>
          <span>${t?.name}</span>
          <button type="button" @click=${this._nextEntity} aria-label="Next entity">›</button>
        </div>
      `;
		}
		return e.navigation.mode === "dots" ? T`
        <div class="nav dots">
          ${e.entities.map((e, t) => T`
              <button
                type="button"
                class=${t === this._activeIndex ? "active" : ""}
                title=${e.name}
                aria-label=${e.name}
                aria-pressed=${t === this._activeIndex ? "true" : "false"}
                @click=${() => this._setActiveIndex(t)}
              ></button>
            `)}
        </div>
      ` : T`
      <div class="nav tabs">
        ${e.entities.map((e, t) => T`
            <button
              type="button"
              class=${t === this._activeIndex ? "active" : ""}
              title=${e.name}
              aria-pressed=${t === this._activeIndex ? "true" : "false"}
              @click=${() => this._setActiveIndex(t)}
            >
              ${e.name}
            </button>
          `)}
      </div>
    `;
	}
	_estimatedGridRows() {
		let e = this._normalized;
		return e ? Mn(e, this._layoutState(), /* @__PURE__ */ new Date()) : 6;
	}
	_estimatedMasonryRows() {
		let e = this._normalized;
		return e ? Nn(e, this._layoutState(), /* @__PURE__ */ new Date()) : 6;
	}
	_hasEmptyWarning() {
		return !!this._warning && this._buckets.length === 0;
	}
	_layoutState() {
		return {
			loading: this._loading,
			warning: !!this._warning,
			emptyGrid: this._hasEmptyWarning(),
			error: !!this._error
		};
	}
	_renderSummary() {
		if (!this._scale || this._buckets.length === 0) return D;
		let e = Infinity, t = -Infinity, n = null;
		for (let { value: r } of this._buckets) r !== null && (n = r, Number.isFinite(r) && (e = Math.min(e, r), t = Math.max(t, r)));
		if (e === Infinity) return T`<div class="summary">No bucket data loaded.</div>`;
		let r = this.hass?.locale?.language;
		return T`
      <div class="summary" aria-live="polite">
        <span>Low ${F(e, this._scale, r)}</span>
        <span>High ${F(t, this._scale, r)}</span>
        <span>Latest ${F(n, this._scale, r)}</span>
      </div>
    `;
	}
	_renderAxisKey() {
		return this._normalized ? T`
      <div class="axis-key" aria-label="Heatmap encoding">
        <span><b>X</b> ${this._xAxisLabel()}</span>
        <span><b>Y</b> ${this._yAxisLabel()}</span>
        <span><b>Color</b> ${this._colorAxisLabel()}</span>
      </div>
    ` : D;
	}
	_renderLegend() {
		if (!this._scale) return D;
		let e = `${this._scale.clippedLow ? "≤ " : ""}${F(this._scale.min, this._scale, this.hass?.locale?.language)}`, t = `${this._scale.clippedHigh ? "≥ " : ""}${F(this._scale.max, this._scale, this.hass?.locale?.language)}`;
		return T`
      <div class="legend">
        <span>${e}</span>
        <div
          class="legend-bar"
          style=${`background: linear-gradient(90deg, ${Qe(this._scale)});`}
        ></div>
        <span>${t}</span>
      </div>
    `;
	}
	async _loadActiveSeries() {
		let e = this._normalized, t = this.hass, n = e?.entities[this._activeIndex];
		if (!e || !t || !n) return;
		let r = this._seriesCacheKey(e, n);
		this._displayedSeriesKey !== r && this._clearDisplayedSeries();
		let i = this._cache.get(r);
		if (i && this._isCacheFresh(i, e.data.refresh_interval)) {
			this._cache.delete(r), this._cache.set(r, i), this._loadSeq += 1, this._inFlightKey = void 0, Q(this._debug, "cache hit", {
				entity: n.entity,
				source: i.result.source,
				buckets: i.result.buckets.length,
				ageMs: Date.now() - i.loadedAt
			}), this._buckets = i.result.buckets, this._scale = i.scale, this._displayedSeriesKey = r, this._warning = i.result.warning, this._error = void 0, this._loading = !1;
			return;
		}
		let a = this._warningBackoff.get(r);
		if (a) {
			if (Date.now() < a.retryAfter) {
				this._warningBackoff.delete(r), this._warningBackoff.set(r, a), this._loadSeq += 1, this._inFlightKey = void 0, this._buckets = a.result.buckets, this._scale = a.scale, this._displayedSeriesKey = r, this._warning = a.result.warning, this._error = void 0, this._loading = !1;
				return;
			}
			this._warningBackoff.delete(r);
		}
		if (this._inFlightKey === r) {
			Q(this._debug, "load already in flight", {
				entity: n.entity,
				queue: bt(e.data.max_concurrent_requests)
			});
			return;
		}
		i && Q(this._debug, "cache stale", {
			entity: n.entity,
			ageMs: Date.now() - i.loadedAt,
			refreshInterval: e.data.refresh_interval
		});
		let o = ++this._loadSeq;
		this._inFlightKey = r, this._loading = !0, this._error = void 0, this._warning = void 0;
		let s = this._debug ? X() : 0, c = this._debug ? X() : 0;
		Q(this._debug, "load start", {
			entity: n.entity,
			provider: e.data.provider,
			range: e.range,
			bucket: e.bucket
		});
		try {
			let i = await yt(async () => {
				if (o !== this._loadSeq) throw new lr();
				return on(t, e, n);
			}, {
				maxConcurrent: e.data.max_concurrent_requests,
				isCancelled: () => o !== this._loadSeq,
				onQueued: (e) => Q(this._debug, "request queued", {
					entity: n.entity,
					...e
				}),
				onStart: (e) => Q(this._debug, "request start", {
					entity: n.entity,
					...e
				})
			});
			if (o !== this._loadSeq) return;
			let a = this._debug ? Z(X() - c) : 0, l = this._debug ? X() : 0, u = i.buckets.length ? Xe(i.buckets, {
				...e.scale,
				...n.scale
			}) : void 0, d = this._debug ? Z(X() - l) : 0, f = i.buckets.some((e) => e.value !== null);
			if (!i.warning || f || this._isStaticConfigWarning(i)) this._warningBackoff.delete(r), this._cache.delete(r), this._cache.set(r, {
				result: i,
				scale: u,
				loadedAt: Date.now()
			}), this._cache.size > ir && this._cache.delete(this._cache.keys().next().value);
			else {
				let t = Date.now(), n = e.data.refresh_interval * 1e3, a = n > 0 ? Math.min(n, ar) : ar;
				this._warningBackoff.delete(r), this._warningBackoff.set(r, {
					result: i,
					scale: u,
					loadedAt: t,
					retryAfter: t + a
				}), this._warningBackoff.size > ir && this._warningBackoff.delete(this._warningBackoff.keys().next().value);
			}
			this._buckets = i.buckets, this._scale = u, this._displayedSeriesKey = r, this._warning = i.warning, Q(this._debug, "load complete", {
				entity: n.entity,
				source: i.source,
				buckets: i.buckets.length,
				fetchMs: a,
				scaleMs: d,
				totalMs: Z(X() - s),
				scaleMin: u?.min,
				scaleMax: u?.max,
				warning: i.warning
			});
		} catch (e) {
			if (e instanceof lr) {
				Q(this._debug, "stale queued load skipped", { entity: n.entity });
				return;
			}
			if (o !== this._loadSeq) return;
			this._error = e instanceof Error ? e.message : "Could not load heatmap data.", this._clearDisplayedSeries(), Q(this._debug, "load failed", {
				entity: n.entity,
				totalMs: Z(X() - s),
				error: this._error
			});
		} finally {
			o === this._loadSeq && (this._inFlightKey = void 0, this._loading = !1);
		}
	}
	_clearDisplayedSeries() {
		this._buckets = [], this._scale = void 0, this._displayedSeriesKey = void 0, this._tooltip = void 0, this._renderLayout = void 0, this._placement = void 0, this._drawHeatmap();
	}
	_requestActiveSeriesLoad() {
		if (!this._disconnected && this._normalized && this.hass) {
			if (this._shouldDeferLoad()) {
				let e = this._normalized.entities[this._activeIndex];
				if (e) {
					let t = this._seriesCacheKey(this._normalized, e);
					this._inFlightKey && this._inFlightKey !== t && (this._loadSeq += 1, this._inFlightKey = void 0, this._loading = !1), this._displayedSeriesKey !== t && (this._clearDisplayedSeries(), this._error = void 0, this._warning = void 0);
				}
				this._deferredLoadPending = !0, Q(this._debug, "load deferred until visible", { queue: bt(this._normalized.data.max_concurrent_requests) });
			} else this._deferredLoadPending = !1, this._loadActiveSeries();
		}
	}
	_shouldDeferLoad() {
		return !this._normalized?.data.defer_until_visible || globalThis.IntersectionObserver === void 0 ? !1 : !this._visibleForLoad;
	}
	_setupVisibilityObserver() {
		this._visibilityObserver?.disconnect(), globalThis.IntersectionObserver === void 0 ? this._visibleForLoad = !0 : (this._visibilityObserver = new IntersectionObserver((e, t) => {
			if (t !== this._visibilityObserver) return;
			let n = e.some((e) => e.isIntersecting || e.intersectionRatio > 0);
			n !== this._visibleForLoad && (this._visibleForLoad = n, n && this._deferredLoadPending && this._requestActiveSeriesLoad());
		}, { rootMargin: "320px 0px" }), this._visibilityObserver.observe(this));
	}
	_setupResizeObserver() {
		this._resizeObserver?.disconnect(), globalThis.ResizeObserver !== void 0 && (this._resizeObserver = new ResizeObserver(() => {
			let e = this.renderRoot?.querySelector(".canvas-wrap");
			if (!e || e.clientWidth <= 0) return;
			let t = Ln(e.clientWidth);
			(this._drawPendingForWidth || this._renderLayout && t !== this._renderLayout.width) && this._drawHeatmap();
		}), this._resizeObserver.observe(this));
	}
	_seriesCacheKey(e, t) {
		return JSON.stringify({
			entity: t.entity,
			range: e.range,
			bucket: e.bucket,
			data: {
				provider: e.data.provider,
				max_cells: e.data.max_cells,
				raw_history_hours: e.data.raw_history_hours
			},
			missing: e.missing.mode,
			scale: {
				...e.scale,
				...t.scale
			}
		});
	}
	_isCacheFresh(e, t) {
		return t <= 0 || Date.now() - e.loadedAt < t * 1e3;
	}
	_isStaticConfigWarning(e) {
		return e.warning ? e.source === "current" || e.warning.includes("data.raw_history_hours") || e.warning.includes("does not expose callApi") : !1;
	}
	_drawHeatmap() {
		let e = this.renderRoot?.querySelector("canvas");
		if (!e) return;
		let t = e.getContext("2d");
		if (!t) return;
		if (!this._scale) {
			this._drawPendingForWidth = !1, this._renderLayout = void 0, this._placement = void 0, this._tooltip = void 0, t.setTransform(1, 0, 0, 1, 0, 0), t.clearRect(0, 0, e.width, e.height);
			return;
		}
		let n = this._debug ? X() : 0, r = e.parentElement?.clientWidth ?? 320;
		if (r <= 0) {
			this._drawPendingForWidth = !0;
			return;
		}
		this._drawPendingForWidth = !1;
		let i = Ln(r), a = this._boundedCanvasHeight(), o = this._calculateLayout(i, a), { canvasWidth: s, height: c } = o, l = window.devicePixelRatio, u = Math.min(Number.isFinite(l) && l > 0 ? l : 1, or / Math.max(s, c), Math.sqrt(sr / (s * c))), d = Math.max(1, Math.floor(s * u)), f = Math.max(1, Math.floor(c * u));
		e.height > f && (e.height = f), e.width !== d && (e.width = d), e.height !== f && (e.height = f), e.style.height = `${c}px`, e.style.width = `${s}px`, t.setTransform(d / s, 0, 0, f / c, 0, 0), t.clearRect(0, 0, s, c), this._drawAxes(t, o);
		for (let e of this._placement?.cells ?? []) {
			let n = this._buckets[e.index];
			if (!n) continue;
			let r = o.cell / e.slots, i = o.gridX + e.col * (o.cell + o.gap) + e.slot * r, a = o.gridY + e.row * (o.cell + o.gap), s = Ze(n.value, this._scale), c = !Number.isFinite(n.value);
			if (c && (t.globalAlpha = .22), t.fillStyle = s, t.fillRect(i, a, r, o.cell), c && (t.globalAlpha = 1), n.quality === "carried") {
				t.fillStyle = "rgba(255, 255, 255, 0.34)";
				let e = Math.min(3, o.cell);
				t.fillRect(i, a + o.cell - e, r, e);
			}
			this._drawCellValue(t, n, o, i, a, s, r);
		}
		this._renderLayout = o, this._lastDrawnLocale = this.hass?.locale?.language ?? "", Q(this._debug, "draw complete", {
			buckets: this._buckets.length,
			cols: o.cols,
			rows: o.rows,
			cell: o.cell,
			width: o.width,
			height: o.height,
			maxCanvasHeight: a,
			ms: Z(X() - n)
		});
	}
	_calculateLayout(e, t) {
		let n = this._normalized?.bucket.interval ?? "day", r = $(n, Math.max(1, this._buckets.length)), i = On(this._buckets, n, r);
		this._placement = i;
		let a = Rn({
			width: e,
			cols: r,
			interval: n,
			labelWidth: this._shouldShowRowLabels() ? Gn(n) : 0,
			reserveValues: this._shouldReserveForTileValues()
		}), { labelWidth: o } = a, s = a.gap, c = this._shouldShowXAxisLabels() ? 18 : 0, l = i.rows, u = a.cell;
		if (t !== void 0 && Number.isFinite(t)) {
			let e = Math.max(0, t - c);
			s = Math.min(s, Math.floor(e / (4 * l - 1))), u = Math.max(1, Math.min(u, Math.floor((e - (l - 1) * s) / l)));
		}
		let d = r * u + Math.max(0, r - 1) * s, f = l * u + Math.max(0, l - 1) * s, p = c + f, ee = Math.max(8, r - 1);
		return {
			canvasWidth: Math.min(a.width, o + d + ee),
			cols: r,
			rows: l,
			cell: u,
			gap: s,
			width: a.width,
			height: p,
			gridX: o,
			gridY: c,
			gridWidth: d,
			gridHeight: f
		};
	}
	_drawCellValue(e, t, n, r, i, a, o = n.cell) {
		if (!this._showTileValues() || !this._scale || t.value === null) return;
		let s = Ut(n.cell);
		if (s <= 0) return;
		let c = this._formatCellValue(t.value, o);
		if (!c) return;
		let l = this._cellTextColor(a), u = l === "#111827" ? "rgba(255, 255, 255, 0.26)" : "rgba(0, 0, 0, 0.32)", d = r + o / 2, f = i + n.cell / 2 + .5, p = Math.max(4, o - 2);
		e.save(), e.font = `600 ${s}px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`, e.textAlign = "center", e.textBaseline = "middle", e.lineJoin = "round", e.lineWidth = Math.max(1.5, s / 4), e.strokeStyle = u, e.fillStyle = l, e.strokeText(c, d, f, p), e.fillText(c, d, f, p), e.restore();
	}
	_formatCellValue(e, t) {
		if (!Number.isFinite(e) || !this._scale) return "";
		if (Math.abs(e) >= 1e3 && t < 24) return this._cellNumberFormat("compact:1", {
			compactDisplay: "short",
			maximumFractionDigits: 1,
			notation: "compact"
		}).format(e);
		let n = Wt(Math.abs(this._scale.max - this._scale.min), t);
		return this._cellNumberFormat(`fixed:${n}`, {
			maximumFractionDigits: n,
			minimumFractionDigits: n
		}).format(e);
	}
	_cellNumberFormat(e, t) {
		let n = `${this.hass?.locale?.language ?? ""}|${e}`, r = this._cellFormatCache.get(n);
		return r || (this._cellFormatCache.size >= 8 && this._cellFormatCache.clear(), r = qe(this.hass?.locale?.language, t), this._cellFormatCache.set(n, r)), r;
	}
	_cellTextColor(e) {
		let t = I(e);
		return t && (.2126 * t.r + .7152 * t.g + .0722 * t.b) / 255 > .62 ? "#111827" : "#ffffff";
	}
	_boundedCanvasHeight() {
		if (!this._shouldBoundToGrid()) return;
		let e = this._config?.grid_options?.rows;
		if (typeof e != "number" || !Number.isFinite(e) || e <= 0) return;
		let t = this._normalized;
		if (t) return Math.max(0, An(e) - Fn(t, this._layoutState()));
	}
	_shouldBoundToGrid() {
		let e = this._normalized?.layout.bound_to_grid ?? "auto";
		if (e === !0) return !0;
		if (e === !1) return !1;
		let t = this._config?.grid_options?.rows;
		return typeof t == "number" && Number.isFinite(t) && t > 0;
	}
	_drawAxes(e, t) {
		if (!this._normalized?.axes.show) return;
		let n = getComputedStyle(this), r = n.getPropertyValue("--secondary-text-color").trim() || "#64748b", i = n.getPropertyValue("--divider-color").trim() || "#d8dee8";
		if (e.save(), e.font = "11px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", e.fillStyle = r, e.strokeStyle = i, e.lineWidth = 1, this._normalized.axes.x_labels) for (let n of this._xAxisTicks(t)) {
			let r = t.gridX + n.col * (t.cell + t.gap), i = n.align === "center" ? r + t.cell / 2 : n.align === "right" ? r + t.cell : r;
			e.textAlign = n.align, e.textBaseline = "top", e.fillText(n.label, i, 0);
		}
		if (this._shouldShowRowLabels() && t.gridX >= 12) {
			e.textAlign = "right", e.textBaseline = "middle";
			for (let n = 0; n < t.rows; n += 1) {
				let r = this._firstBucketInRow(n);
				if (!r) continue;
				let i = t.gridY + n * (t.cell + t.gap) + t.cell / 2;
				e.fillText(this._rowLabel(r.start), t.gridX - 8, i, Math.max(1, t.gridX - 12));
			}
			e.beginPath(), e.moveTo(t.gridX - 3.5, t.gridY), e.lineTo(t.gridX - 3.5, t.gridY + t.gridHeight), e.stroke();
		}
		e.restore();
	}
	_handleCanvasMove(e) {
		if (!this._renderLayout || !this._scale || !this._normalized?.tooltip.show) return;
		let t = e.currentTarget, n = t.getBoundingClientRect();
		if (n.width <= 0 || n.height <= 0) {
			this._tooltip = void 0;
			return;
		}
		let r = e.clientX - n.left, i = e.clientY - n.top, a = r * this._renderLayout.canvasWidth / n.width, o = i * this._renderLayout.height / n.height, s = this._renderLayout.cell + this._renderLayout.gap;
		if (a < this._renderLayout.gridX || a > this._renderLayout.gridX + this._renderLayout.gridWidth || o < this._renderLayout.gridY || o > this._renderLayout.gridY + this._renderLayout.gridHeight) {
			this._tooltip = void 0;
			return;
		}
		let c = Math.floor((a - this._renderLayout.gridX) / s), l = Math.floor((o - this._renderLayout.gridY) / s), u = a - this._renderLayout.gridX - c * s, d = o - this._renderLayout.gridY - l * s;
		if (u >= this._renderLayout.cell || d >= this._renderLayout.cell) {
			this._tooltip = void 0;
			return;
		}
		let f = (this._placement?.cells ?? []).filter((e) => e.row === l && e.col === c), p = f[0]?.slots ?? 1, ee = Math.min(p - 1, Math.max(0, Math.floor(u / this._renderLayout.cell * p))), m = f.find((e) => e.slot === ee) ?? f[0], h = m ? this._buckets[m.index] : void 0;
		if (!m || !h) {
			this._tooltip = void 0;
			return;
		}
		let te = m.slots > 1 || m.repeatedLocalStart ? ` (${kn(h.start)})` : "", ne = `${this._formatDate(h.start)}${te} - ${this._formatDate(h.end)}: ${F(h.value, this._scale, this.hass?.locale?.language)}`, g = t.parentElement?.clientWidth || n.width;
		this._tooltip = {
			x: Math.max(0, Math.min(r + 12, Math.max(0, g - cr))),
			y: Math.max(4, i - 28),
			bucket: h,
			label: ne
		};
	}
	_handleCanvasClick() {
		this._openActiveEntityDetails();
	}
	_handleCanvasKeyDown(e) {
		(e.key === "Enter" || e.key === " ") && (e.preventDefault(), this._openActiveEntityDetails());
	}
	_openActiveEntityDetails() {
		let e = this._normalized?.entities[this._activeIndex];
		e && this.dispatchEvent(new CustomEvent("hass-more-info", {
			bubbles: !0,
			composed: !0,
			detail: { entityId: e.entity }
		}));
	}
	_showTileValues() {
		return this._tileValuesOverride ?? this._normalized?.tiles.show_values ?? !1;
	}
	_shouldReserveForTileValues() {
		return !!(this._normalized?.tiles.show_values || this._normalized?.tiles.show_value_toggle);
	}
	_toggleTileValues(e) {
		e.stopPropagation(), this._tileValuesOverride = !this._showTileValues();
	}
	_heatmapDescription(e) {
		return `${e} heatmap. X axis ${this._xAxisLabel()}, Y axis ${this._yAxisLabel()}, color ${this._colorAxisLabel()}. Press Enter to open entity details.`;
	}
	_clearTooltip() {
		this._tooltip = void 0;
	}
	_setActiveIndex(e) {
		!this._normalized || e < 0 || e >= this._normalized.entities.length || (this._activeIndex = e);
	}
	_resolveActiveIndex(e, t) {
		return t ? Math.max(0, e.entities.findIndex((e) => e.entity === t)) : Math.min(this._activeIndex, e.entities.length - 1);
	}
	_previousEntity() {
		if (!this._normalized) return;
		let e = this._normalized.entities.length;
		this._activeIndex = (this._activeIndex + e - 1) % e;
	}
	_nextEntity() {
		this._normalized && (this._activeIndex = (this._activeIndex + 1) % this._normalized.entities.length);
	}
	_handleSelectChange(e) {
		let t = e.target;
		this._setActiveIndex(Number(t.value));
	}
	_formatEntityState(e) {
		if (this.hass?.formatEntityState) return this.hass.formatEntityState(e);
		let t = e.attributes.unit_of_measurement ? ` ${String(e.attributes.unit_of_measurement)}` : "";
		return `${e.state}${t}`;
	}
	_formatDate(e) {
		return Xn(e, this._normalized?.bucket.interval ?? "day", this.hass?.locale?.language);
	}
	_xAxisLabel() {
		return Qn(this._normalized?.bucket.interval).x;
	}
	_yAxisLabel() {
		return Qn(this._normalized?.bucket.interval).y;
	}
	_colorAxisLabel() {
		return `${this._bucketValueLabel(this._normalized?.bucket.value)}${this._scale?.unit ? ` (${this._scale.unit})` : ""}`;
	}
	_bucketValueLabel(e) {
		switch (e) {
			case "mean": return "average value";
			case "max": return "peak value";
			case "min": return "low value";
			case "last":
			case "state": return "last value";
			case "sum": return "total";
			case "delta":
			case "change": return "change";
			case "count": return "sample count";
			case "percent_on": return "percent on";
			case "duration_on": return "time on";
			default: return "bucket value";
		}
	}
	_shouldShowRowLabels() {
		return !!(this._normalized?.axes.show && this._normalized.axes.y_labels && this._buckets.length > 0);
	}
	_shouldShowXAxisLabels() {
		return !!(this._normalized?.axes.show && this._normalized.axes.x_labels && this._buckets.length > 0);
	}
	_xAxisTicks(e) {
		let t = this._normalized?.bucket.interval;
		return t === "hour" ? this._timeTicks([
			0,
			6,
			12,
			18,
			23
		]) : t === "5minute" ? $n() : t === "day" ? er(this.hass?.locale?.language) : t === "month" ? tr(this.hass?.locale?.language) : [{
			col: 0,
			label: "Start",
			align: "left"
		}, {
			col: Math.max(0, e.cols - 1),
			label: "End",
			align: "right"
		}];
	}
	_timeTicks(e) {
		return e.map((t, n) => {
			let r = this._firstBucketInColumn(t);
			return {
				col: t,
				label: r ? this._formatHour(r.start) : String(t),
				align: n === 0 ? "left" : n === e.length - 1 ? "right" : "center"
			};
		});
	}
	_firstBucketInRow(e) {
		let t = this._placement?.cells.find((t) => t.row === e);
		return t ? this._buckets[t.index] : void 0;
	}
	_firstBucketInColumn(e) {
		let t = this._placement?.cells.find((t) => t.col === e);
		return t ? this._buckets[t.index] : void 0;
	}
	_formatHour(e) {
		return N(this.hass?.locale?.language, { hour: "numeric" }).formatToParts(e).filter((e) => e.type === "hour" || e.type === "dayPeriod").map((e) => e.value.toLowerCase()).join("").replace(/\s/g, "");
	}
	_rowLabel(e) {
		return Zn(e, this._normalized?.bucket.interval ?? "day", this.hass?.locale?.language);
	}
	static {
		this.styles = o`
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
      max-width: min(100%, ${cr}px);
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
  `;
	}
}, dr = class extends j {
	constructor(...e) {
		super(...e), this._form = dn();
	}
	static {
		this.properties = {
			hass: { attribute: !1 },
			_config: { state: !0 }
		};
	}
	setConfig(e) {
		this._config = e;
	}
	render() {
		return this._config ? T`
      <ha-form
        .hass=${this.hass}
        .data=${this._editorData()}
        .schema=${this._form.schema}
        .computeLabel=${this._form.computeLabel}
        .computeHelper=${this._form.computeHelper}
        @value-changed=${this._handleValueChanged}
      ></ha-form>
      ${this._renderEntityNameEditor()}
    ` : D;
	}
	_editorData() {
		let { entity: e, ...t } = this._config ?? {};
		return {
			...t,
			entities: fn(this._config ?? {})
		};
	}
	_handleValueChanged(e) {
		if (!this._config) return;
		let t = e.detail.value ?? {}, n = this._selectedEntities(t.entities), r = {
			...this._config,
			...t,
			entities: mn(this._config, n)
		};
		this._applyConfig(r);
	}
	_selectedEntities(e) {
		return Array.isArray(e) ? e.filter((e) => typeof e == "string" && e.length > 0) : typeof e == "string" && e.length > 0 ? [e] : fn(this._config ?? {});
	}
	_renderEntityNameEditor() {
		if (!this._config) return D;
		let e = mn(this._config, fn(this._config));
		return e.length === 0 ? D : T`
      <section class="editor-section" aria-label="Entity labels">
        <div class="editor-title">Entity labels</div>
        <div class="editor-helper">
          Optional tab/card labels. Leave blank to use Home Assistant's entity name.
        </div>
        ${e.map((e) => {
			let t = typeof e == "string" ? e : e.entity, n = typeof e == "string" ? "" : e.name ?? "";
			return T`
            <label class="alias-row">
              <span class="alias-copy">
                <span class="alias-entity">${t}</span>
                <span class="alias-default">${this._defaultEntityName(t)}</span>
              </span>
              <input
                .value=${n}
                placeholder="Use Home Assistant name"
                @input=${(e) => this._handleEntityNameInput(t, e)}
              />
            </label>
          `;
		})}
      </section>
    `;
	}
	_handleEntityNameInput(e, t) {
		if (!this._config) return;
		let n = t.target;
		this._applyConfig(hn(this._config, e, n.value));
	}
	_defaultEntityName(e) {
		let t = V(this.hass, e);
		return t && this.hass?.formatEntityName ? this.hass.formatEntityName(t) : t?.attributes.friendly_name ? String(t.attributes.friendly_name) : e;
	}
	_applyConfig(e) {
		delete e.entity, this._config = e, this.dispatchEvent(new CustomEvent("config-changed", {
			bubbles: !0,
			composed: !0,
			detail: { config: e }
		}));
	}
	static {
		this.styles = o`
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
  `;
	}
};
if (customElements.get("universal-heatmap-card") || customElements.define(dt, ur), customElements.get(rr) || customElements.define(rr, dr), typeof window < "u") {
	let e = window.customCards ??= [];
	e.some((e) => e?.type === "universal-heatmap-card") || e.push({
		type: dt,
		name: ft,
		preview: !0,
		description: "Canvas heatmaps for Home Assistant recorder statistics and short history ranges.",
		documentationURL: "https://github.com/gcs8/universal-heatmap-card"
	});
}
console.info(`%c${ft}%c ${pt}`, "color: #3a6ea5; font-weight: 700;", "color: inherit;");
