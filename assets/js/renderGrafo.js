class RenderGrafo {
  constructor(datos, motor) {
    this.datos = datos;
    this.motor = motor;

    this.lienzo = document.getElementById('lienzo-grafo');
    this.contexto = this.lienzo.getContext('2d');
    this.contenedor = document.getElementById('contenedor-lienzo');

    this.panelInfo = document.getElementById('info-nodo');
    this.infoId = document.getElementById('info-nodo-id');
    this.infoDesc = document.getElementById('info-nodo-desc');
    this.infoTrans = document.getElementById('info-nodo-trans');

    this.unidad = 108;
    this.radioNodo = 21;
    this.transformacion = { x: 60, y: 40, escala: 1 };

    this.arrastrando = false;
    this.ultimoPuntero = null;
    this.nodoResaltado = null;
    this.nodoSeleccionado = null;

    this.animacion = null;
    this.idAnimacion = null;
    this.alTerminarAnimacion = null;

    this.posiciones = this.definirPosiciones();
    this.aristasValidas = this.construirAristasDesdeMatriz();
    this.paleta = {
      normal: { relleno: '#14161b', borde: '#374151', texto: '#d1d5db' },
      activo: { relleno: '#f59e0b', borde: '#fbbf24', texto: '#0d0e11' },
      visitado: { relleno: '#261f12', borde: '#b45309', texto: '#fde68a' },
      final: { relleno: '#0f2419', borde: '#22c55e', texto: '#86efac' },
      finalActivo: { relleno: '#22c55e', borde: '#4ade80', texto: '#0d0e11' },
      rechazo: { relleno: '#1f1215', borde: '#7f1d1d', texto: '#fca5a5' },
      rechazoActivo: { relleno: '#ef4444', borde: '#f87171', texto: '#ffffff' },
      seleccionado: { relleno: '#2a2210', borde: '#f59e0b', texto: '#fbbf24' }
    };

    this.vincularEventos();
  }

  definirPosiciones() {
    return {
      0:  { x: 0.0, y: 2.0 },
      1:  { x: 1.4, y: 0.6 },
      2:  { x: 2.8, y: 0.1 },
      3:  { x: 4.1, y: 0.1 },
      4:  { x: 5.4, y: 0.1 },
      13: { x: 2.8, y: 1.1 },
      14: { x: 4.1, y: 1.1 },
      15: { x: 5.4, y: 1.1 },
      5:  { x: 1.4, y: 2.0 },
      6:  { x: 2.8, y: 2.0 },
      7:  { x: 4.1, y: 2.0 },
      8:  { x: 5.4, y: 2.0 },
      9:  { x: 1.4, y: 3.4 },
      10: { x: 2.8, y: 2.9 },
      11: { x: 4.1, y: 2.9 },
      12: { x: 5.4, y: 2.9 },
      16: { x: 2.8, y: 3.9 },
      17: { x: 4.1, y: 3.9 },
      18: { x: 5.4, y: 3.9 },
      19: { x: 6.7, y: 3.9 },
      20: { x: 3.4, y: 5.2 }
    };
  }

  construirAristasDesdeMatriz() {
    const aristas = [];
    const { matrizTransicion, alfabeto, estadoRechazo } = this.datos;
    for (let origen = 0; origen < matrizTransicion.length; origen++) {
      for (let col = 0; col < alfabeto.length; col++) {
        const destino = matrizTransicion[origen][col];
        if (destino !== estadoRechazo) {
          aristas.push({ origen, destino, simbolo: alfabeto[col] });
        }
      }
    }
    return aristas;
  }

  grafoALienzo(gx, gy) {
    return {
      x: gx * this.unidad * this.transformacion.escala + this.transformacion.x,
      y: gy * this.unidad * this.transformacion.escala + this.transformacion.y
    };
  }

  nodoEnCoordenada(cx, cy) {
    const radio = this.radioNodo * this.transformacion.escala + 4;
    for (let q = 0; q < this.datos.totalEstados; q++) {
      const p = this.grafoALienzo(this.posiciones[q].x, this.posiciones[q].y);
      if (Math.hypot(cx - p.x, cy - p.y) <= radio) return q;
    }
    return null;
  }

  obtenerColorNodo(q, visitados) {
    const { estadoActual, terminado, aceptada } = this.motor;
    const esFinal = this.datos.estadosFinales.includes(q);
    const esRechazo = q === this.datos.estadoRechazo;

    if (esRechazo && estadoActual === q) return this.paleta.rechazoActivo;
    if (terminado && aceptada && q === estadoActual) return this.paleta.finalActivo;
    if (terminado && !aceptada && q === estadoActual) return this.paleta.rechazoActivo;
    if (!terminado && q === estadoActual) return this.paleta.activo;
    if (q === this.nodoSeleccionado) return this.paleta.seleccionado;
    if (esRechazo) return this.paleta.rechazo;
    if (esFinal) return this.paleta.final;
    if (visitados.has(q)) return this.paleta.visitado;
    return this.paleta.normal;
  }

  dibujarFlechaRecta(p1, p2, simbolo, color, grosor, punteada = false) {
    const ctx = this.contexto;
    const escala = this.transformacion.escala;
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const longitud = Math.hypot(dx, dy) || 1;
    const nx = dx / longitud;
    const ny = dy / longitud;

    const r1 = this.radioNodo * escala;
    const r2 = (this.radioNodo + 2) * escala;
    const ax = p1.x + nx * r1;
    const ay = p1.y + ny * r1;
    const bx = p2.x - nx * r2;
    const by = p2.y - ny * r2;

    ctx.save();
    ctx.beginPath();
    if (punteada) ctx.setLineDash([6 * escala, 4 * escala]);
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.strokeStyle = color;
    ctx.lineWidth = grosor;
    ctx.stroke();
    ctx.restore();

    const angulo = Math.atan2(by - ay, bx - ax);
    const punta = Math.max(5, 8 * escala);
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - punta * Math.cos(angulo - 0.4), by - punta * Math.sin(angulo - 0.4));
    ctx.lineTo(bx - punta * Math.cos(angulo + 0.4), by - punta * Math.sin(angulo + 0.4));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();

    if (simbolo) {
      const mx = (ax + bx) / 2;
      const my = (ay + by) / 2;
      const tamFuente = Math.max(9, Math.min(13, 11 * escala));
      ctx.font = `600 ${tamFuente}px 'JetBrains Mono', monospace`;
      const anchoEtiqueta = ctx.measureText(simbolo).width + 8;
      const altoEtiqueta = tamFuente + 5;

      ctx.fillStyle = '#0d0e11';
      ctx.fillRect(mx - anchoEtiqueta / 2, my - altoEtiqueta / 2, anchoEtiqueta, altoEtiqueta);
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(simbolo, mx, my);
    }
  }

  dibujarBucleRechazo(activo, simboloActivo) {
    const ctx = this.contexto;
    const escala = this.transformacion.escala;
    const centro = this.grafoALienzo(this.posiciones[this.datos.estadoRechazo].x, this.posiciones[this.datos.estadoRechazo].y);
    const r = this.radioNodo * escala;
    const color = activo ? '#ef4444' : '#4b2329';

    const inicioX = centro.x + r * 0.55;
    const inicioY = centro.y + r * 0.82;
    const finX = centro.x - r * 0.55;
    const finY = centro.y + r * 0.82;
    const cp1x = centro.x + r * 1.9;
    const cp1y = centro.y + r * 2.8;
    const cp2x = centro.x - r * 1.9;
    const cp2y = centro.y + r * 2.8;

    ctx.beginPath();
    ctx.moveTo(inicioX, inicioY);
    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, finX, finY);
    ctx.strokeStyle = color;
    ctx.lineWidth = activo ? 2.2 : 1.2;
    ctx.stroke();

    const angulo = Math.atan2(finY - cp2y, finX - cp2x);
    const punta = Math.max(5, 7 * escala);
    ctx.beginPath();
    ctx.moveTo(finX, finY);
    ctx.lineTo(finX - punta * Math.cos(angulo - 0.45), finY - punta * Math.sin(angulo - 0.45));
    ctx.lineTo(finX - punta * Math.cos(angulo + 0.45), finY - punta * Math.sin(angulo + 0.45));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();

    const texto = activo && simboloActivo ? simboloActivo : 'Σ';
    const tamFuente = Math.max(9, Math.min(12, 11 * escala));
    ctx.font = `600 ${tamFuente}px 'JetBrains Mono', monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = activo ? '#fca5a5' : '#7f1d1d';
    ctx.fillText(texto, centro.x, centro.y + r * 2.55);
  }

  dibujar() {
    const ancho = this.contenedor.clientWidth;
    const alto = this.contenedor.clientHeight;
    if (ancho === 0 || alto === 0) return;

    const dpr = window.devicePixelRatio || 1;
    if (this.lienzo.width !== Math.floor(ancho * dpr) || this.lienzo.height !== Math.floor(alto * dpr)) {
      this.lienzo.width = Math.floor(ancho * dpr);
      this.lienzo.height = Math.floor(alto * dpr);
    }

    const ctx = this.contexto;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, ancho, alto);

    const historial = this.motor.historial;
    const visitados = new Set(historial.flatMap(p => [p.desde, p.hacia]));
    const aristasRecorridas = new Set(historial.map(p => `${p.desde}>${p.hacia}`));
    const ultimoPaso = historial.length > 0 ? historial[historial.length - 1] : null;
    const ultimaClave = ultimoPaso ? `${ultimoPaso.desde}>${ultimoPaso.hacia}` : null;

    // Retícula sutil de fondo
    ctx.fillStyle = '#1d2028';
    for (let gx = -1; gx <= 8; gx += 0.5) {
      for (let gy = -1; gy <= 6; gy += 0.5) {
        const p = this.grafoALienzo(gx, gy);
        if (p.x > 0 && p.x < ancho && p.y > 0 && p.y < alto) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Aristas válidas del árbol de Scorpion
    this.aristasValidas.forEach(({ origen, destino, simbolo }) => {
      const p1 = this.grafoALienzo(this.posiciones[origen].x, this.posiciones[origen].y);
      const p2 = this.grafoALienzo(this.posiciones[destino].x, this.posiciones[destino].y);
      const clave = `${origen}>${destino}`;
      const esUltima = clave === ultimaClave;
      const esPrevia = aristasRecorridas.has(clave);
      const esSeleccionada = origen === this.nodoSeleccionado || destino === this.nodoSeleccionado;

      let color = '#2f3542';
      let grosor = 1.2;
      if (esUltima) { color = '#f59e0b'; grosor = 2.5; }
      else if (esSeleccionada) { color = '#fbbf24'; grosor = 2; }
      else if (esPrevia) { color = '#b45309'; grosor = 2; }

      this.dibujarFlechaRecta(p1, p2, simbolo, color, grosor);
    });

    // Flecha dinámica hacia Q_Reject solo si ocurrió un fallo
    const pasoPrimerRechazo = historial.find(p => p.esRechazo && !p.yaEstabaEnRechazo);
    if (pasoPrimerRechazo) {
      const p1 = this.grafoALienzo(this.posiciones[pasoPrimerRechazo.desde].x, this.posiciones[pasoPrimerRechazo.desde].y);
      const p2 = this.grafoALienzo(this.posiciones[pasoPrimerRechazo.hacia].x, this.posiciones[pasoPrimerRechazo.hacia].y);
      const etiqueta = pasoPrimerRechazo.fueraAlfabeto
        ? `${pasoPrimerRechazo.simbolo} (∉Σ)`
        : pasoPrimerRechazo.simbolo;
      this.dibujarFlechaRecta(p1, p2, etiqueta, '#ef4444', 2.2, true);
    }

    // Bucle propio de Q_Reject
    const bucleActivo = Boolean(ultimoPaso && ultimoPaso.yaEstabaEnRechazo);
    this.dibujarBucleRechazo(bucleActivo, bucleActivo ? ultimoPaso.simbolo : null);

    // Partícula animada de transición
    if (this.animacion) {
      this.dibujarParticulaAnimada();
    }

    // Flecha de estado inicial apuntando a Q0
    const escala = this.transformacion.escala;
    const pInicio = this.grafoALienzo(this.posiciones[0].x, this.posiciones[0].y);
    const r = this.radioNodo * escala;
    const largoFlecha = r + 24 * escala;
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(pInicio.x - largoFlecha, pInicio.y);
    ctx.lineTo(pInicio.x - r - 2, pInicio.y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(pInicio.x - r - 2, pInicio.y);
    ctx.lineTo(pInicio.x - r - 9 * escala, pInicio.y - 5 * escala);
    ctx.lineTo(pInicio.x - r - 9 * escala, pInicio.y + 5 * escala);
    ctx.closePath();
    ctx.fillStyle = '#f59e0b';
    ctx.fill();

    // Nodos (estados Q0..Q19 y Q_Reject)
    for (let q = 0; q < this.datos.totalEstados; q++) {
      const p = this.grafoALienzo(this.posiciones[q].x, this.posiciones[q].y);
      const col = this.obtenerColorNodo(q, visitados);
      const esFinal = this.datos.estadosFinales.includes(q);
      const esActual = q === this.motor.estadoActual;

      if (esActual) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 6 * escala, 0, Math.PI * 2);
        ctx.fillStyle = q === this.datos.estadoRechazo
          ? 'rgba(239, 68, 68, 0.2)'
          : (this.motor.terminado && this.motor.aceptada ? 'rgba(34, 197, 94, 0.22)' : 'rgba(245, 158, 11, 0.2)');
        ctx.fill();
      }

      if (esFinal) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 4.5 * escala, 0, Math.PI * 2);
        ctx.strokeStyle = this.motor.terminado && this.motor.aceptada && esActual ? '#4ade80' : '#22c55e';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = col.relleno;
      ctx.fill();
      ctx.strokeStyle = col.borde;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      if (q === this.nodoResaltado) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 4, 0, Math.PI * 2);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([3, 3]);
        ctx.stroke();
        ctx.restore();
      }

      const etiqueta = q === this.datos.estadoRechazo ? 'QR' : `Q${q}`;
      const tamFuente = Math.max(9, Math.min(13, 11 * escala));
      ctx.font = `700 ${tamFuente}px 'JetBrains Mono', monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = col.texto;
      ctx.fillText(etiqueta, p.x, p.y);

      // Etiqueta discreta con el nombre del Fatality junto a cada estado final
      if (esFinal) {
        const remate = this.datos.rematesPorEstado[q];
        const tamEtiqueta = Math.max(9, Math.min(12, 10.5 * escala));
        ctx.font = `600 ${tamEtiqueta}px 'Inter', sans-serif`;
        ctx.textAlign = 'left';
        ctx.fillStyle = esActual && this.motor.aceptada ? '#4ade80' : '#6b7280';
        ctx.fillText(remate.nombre, p.x + r + 11 * escala, p.y);
      }
    }
  }

  dibujarParticulaAnimada() {
    const ctx = this.contexto;
    const escala = this.transformacion.escala;
    const { desde, hacia, progreso, esRechazo } = this.animacion;
    const t = progreso < 0.5 ? 2 * progreso * progreso : 1 - Math.pow(-2 * progreso + 2, 2) / 2;

    let sx;
    let sy;

    if (desde === hacia) {
      const c = this.grafoALienzo(this.posiciones[desde].x, this.posiciones[desde].y);
      const r = this.radioNodo * escala;
      const angulo = Math.PI * 0.25 + t * Math.PI * 0.5;
      sx = c.x + Math.cos(angulo) * r * 1.4;
      sy = c.y + Math.sin(angulo) * r * 2.1;
    } else {
      const p1 = this.grafoALienzo(this.posiciones[desde].x, this.posiciones[desde].y);
      const p2 = this.grafoALienzo(this.posiciones[hacia].x, this.posiciones[hacia].y);
      sx = p1.x + (p2.x - p1.x) * t;
      sy = p1.y + (p2.y - p1.y) * t;
    }

    ctx.beginPath();
    ctx.arc(sx, sy, 5.5 * escala, 0, Math.PI * 2);
    ctx.fillStyle = esRechazo ? '#ef4444' : '#f59e0b';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sx, sy, 2.5 * escala, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }

  animarTransicion(paso, duracion, alTerminar) {
    this.animacion = {
      desde: paso.desde,
      hacia: paso.hacia,
      esRechazo: paso.esRechazo,
      progreso: 0,
      duracion: Math.max(90, Math.min(280, duracion))
    };
    this.alTerminarAnimacion = alTerminar;

    if (this.idAnimacion) cancelAnimationFrame(this.idAnimacion);
    const iniciar = performance.now();

    const ciclo = (ahora) => {
      if (!this.animacion) return;
      const transcurrido = ahora - iniciar;
      this.animacion.progreso = Math.min(1, transcurrido / this.animacion.duracion);
      this.dibujar();

      if (this.animacion.progreso < 1) {
        this.idAnimacion = requestAnimationFrame(ciclo);
      } else {
        const callback = this.alTerminarAnimacion;
        this.animacion = null;
        this.idAnimacion = null;
        this.alTerminarAnimacion = null;
        this.dibujar();
        if (callback) callback();
      }
    };

    this.idAnimacion = requestAnimationFrame(ciclo);
  }

  detenerAnimacion() {
    if (this.idAnimacion) cancelAnimationFrame(this.idAnimacion);
    this.animacion = null;
    this.idAnimacion = null;
    this.alTerminarAnimacion = null;
  }

  ajustarVista() {
    const ancho = this.contenedor.clientWidth;
    const alto = this.contenedor.clientHeight;
    if (ancho === 0 || alto === 0) return;

    const coords = Object.values(this.posiciones);
    const minX = Math.min(...coords.map(c => c.x)) - 0.5;
    const maxX = Math.max(...coords.map(c => c.x)) + 1.1;
    const minY = Math.min(...coords.map(c => c.y)) - 0.4;
    const maxY = Math.max(...coords.map(c => c.y)) + 0.9;

    const anchoGrafo = (maxX - minX) * this.unidad;
    const altoGrafo = (maxY - minY) * this.unidad;
    const margen = 28;
    const escala = Math.min((ancho - margen * 2) / anchoGrafo, (alto - margen * 2) / altoGrafo, 1.15);

    this.transformacion.escala = escala;
    this.transformacion.x = (ancho - (maxX + minX) * this.unidad * escala) / 2;
    this.transformacion.y = (alto - (maxY + minY) * this.unidad * escala) / 2;
    this.dibujar();
  }

  acercarAlejar(factor, cx, cy) {
    const centroX = cx ?? this.contenedor.clientWidth / 2;
    const centroY = cy ?? this.contenedor.clientHeight / 2;
    const nuevaEscala = Math.min(2.6, Math.max(0.35, this.transformacion.escala * factor));
    const proporcion = nuevaEscala / this.transformacion.escala;

    this.transformacion.x = centroX - (centroX - this.transformacion.x) * proporcion;
    this.transformacion.y = centroY - (centroY - this.transformacion.y) * proporcion;
    this.transformacion.escala = nuevaEscala;
    this.dibujar();
  }

  mostrarInfoNodo(q) {
    const fila = this.datos.matrizTransicion[q];
    const validas = [];
    this.datos.alfabeto.forEach((simbolo, col) => {
      if (fila[col] !== this.datos.estadoRechazo) {
        validas.push(`${simbolo} → Q${fila[col]}`);
      }
    });

    this.infoId.textContent = this.motor.obtenerNombreEstado(q);
    this.infoDesc.textContent = this.datos.descripcionesEstado[q] || '';
    this.infoTrans.textContent = validas.length > 0
      ? `Transiciones válidas: ${validas.join('  |  ')}`
      : 'Cualquier símbolo lleva a Q_Reject';
    this.panelInfo.style.display = 'block';
  }

  ocultarInfoNodo() {
    this.panelInfo.style.display = 'none';
  }

  limpiarSeleccion() {
    this.nodoSeleccionado = null;
    this.nodoResaltado = null;
    this.ocultarInfoNodo();
  }

  vincularEventos() {
    this.contenedor.addEventListener('wheel', (e) => {
      e.preventDefault();
      const rect = this.contenedor.getBoundingClientRect();
      this.acercarAlejar(e.deltaY < 0 ? 1.12 : 0.89, e.clientX - rect.left, e.clientY - rect.top);
    }, { passive: false });

    this.contenedor.addEventListener('mousedown', (e) => {
      const rect = this.contenedor.getBoundingClientRect();
      const q = this.nodoEnCoordenada(e.clientX - rect.left, e.clientY - rect.top);
      if (q !== null) {
        this.nodoSeleccionado = q;
        this.mostrarInfoNodo(q);
        this.dibujar();
      } else {
        this.nodoSeleccionado = null;
        this.ocultarInfoNodo();
      }
      this.arrastrando = true;
      this.ultimoPuntero = { x: e.clientX, y: e.clientY };
    });

    this.contenedor.addEventListener('mousemove', (e) => {
      const rect = this.contenedor.getBoundingClientRect();
      if (this.arrastrando && this.ultimoPuntero) {
        this.transformacion.x += e.clientX - this.ultimoPuntero.x;
        this.transformacion.y += e.clientY - this.ultimoPuntero.y;
        this.ultimoPuntero = { x: e.clientX, y: e.clientY };
        this.dibujar();
        return;
      }

      const q = this.nodoEnCoordenada(e.clientX - rect.left, e.clientY - rect.top);
      if (q !== this.nodoResaltado) {
        this.nodoResaltado = q;
        this.dibujar();
      }
      this.contenedor.style.cursor = q !== null ? 'pointer' : 'grab';
      if (q !== null) this.mostrarInfoNodo(q);
      else if (this.nodoSeleccionado === null) this.ocultarInfoNodo();
    });

    window.addEventListener('mouseup', () => {
      this.arrastrando = false;
      this.ultimoPuntero = null;
    });

    this.contenedor.addEventListener('mouseleave', () => {
      this.nodoResaltado = null;
      this.dibujar();
    });

    this.contenedor.addEventListener('dblclick', () => {
      this.limpiarSeleccion();
      this.ajustarVista();
    });
  }
}