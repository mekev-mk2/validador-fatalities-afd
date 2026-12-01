(() => {
  const motor = new MotorAfd(datosAfd);
  const grafo = new RenderGrafo(datosAfd, motor);

  const entradaCadena = document.getElementById('entrada-cadena');
  const btnEjecutar = document.getElementById('btn-ejecutar');
  const btnPaso = document.getElementById('btn-paso');
  const btnReiniciar = document.getElementById('btn-reiniciar');
  const selectorVelocidad = document.getElementById('selector-velocidad');
  const btnBorrarUltimo = document.getElementById('btn-borrar-ultimo');

  const contenedorTira = document.getElementById('tira-caracteres');
  const tablaMatriz = document.getElementById('tabla-matriz');
  const terminalLogs = document.getElementById('terminal-logs');
  const ayudaVisualizador = document.getElementById('ayuda-visualizador');

  const barraEstado = document.getElementById('barra-estado');
  const barraPosicion = document.getElementById('barra-posicion');
  const barraDescripcion = document.getElementById('barra-descripcion');
  const barraResultado = document.getElementById('barra-resultado');

  const botonesPestana = document.querySelectorAll('.pestana');
  const vistasPanel = document.querySelectorAll('.vista-panel');
  const botonesTecla = document.querySelectorAll('.btn-tecla[data-simbolo]');
  const botonesCombo = document.querySelectorAll('.btn-combo[data-cadena]');

  let ejecutando = false;
  let simulacionIniciada = false;
  let vistaActual = 'diagrama';
  let idEjecucion = 0;

  function escaparHtml(texto) {
    return String(texto)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function esperar(ms) {
    return new Promise(resolver => setTimeout(resolver, ms));
  }

  function obtenerVelocidad() {
    return parseInt(selectorVelocidad.value, 10);
  }

  function configurarBotones() {
    btnEjecutar.disabled = ejecutando || motor.terminado;
    btnPaso.disabled = ejecutando || motor.terminado;
  }

  // Construcción de la tabla matricial 21x7 desde datosAfd
  function construirTablaMatriz() {
    const { alfabeto, matrizTransicion, estadosFinales, estadoRechazo } = datosAfd;
    let html = '<thead><tr><th>δ</th>';
    alfabeto.forEach((simbolo, col) => {
      const icono = datosAfd.infoSimbolos[simbolo]?.icono || '';
      html += `<th id="col-sim-${col}">${simbolo} (${icono})</th>`;
    });
    html += '</tr></thead><tbody>';

    matrizTransicion.forEach((fila, estado) => {
      const esFinal = estadosFinales.includes(estado);
      const esRechazo = estado === estadoRechazo;
      const claseEncabezado = esFinal ? 'estado-final' : (esRechazo ? 'estado-rechazo' : '');
      const marca = estado === datosAfd.estadoInicial ? '→ ' : (esFinal ? '* ' : '');
      const nombreEstado = motor.obtenerNombreEstado(estado);

      html += `<tr id="fila-q-${estado}"><th class="${claseEncabezado}">${marca}${nombreEstado}</th>`;
      fila.forEach((destino, col) => {
        const destinoEsRechazo = destino === estadoRechazo;
        const claseCelda = destinoEsRechazo ? 'celda-rechazo' : 'celda-valida';
        const etiquetaDestino = motor.obtenerNombreEstado(destino);
        html += `<td id="celda-${estado}-${col}" class="${claseCelda}">${etiquetaDestino}</td>`;
      });
      html += '</tr>';
    });

    html += '</tbody>';
    tablaMatriz.innerHTML = html;
  }

  function limpiarResaltadoMatriz() {
    tablaMatriz.querySelectorAll('.fila-activa, .columna-activa, .celda-activa, .celda-activa-error')
      .forEach(el => el.classList.remove('fila-activa', 'columna-activa', 'celda-activa', 'celda-activa-error'));
  }

  function resaltarMatriz(paso) {
    limpiarResaltadoMatriz();
    if (!paso) return;

    const filaEl = document.getElementById(`fila-q-${paso.desde}`);
    if (filaEl) filaEl.classList.add('fila-activa');

    if (!paso.fueraAlfabeto) {
      const colEl = document.getElementById(`col-sim-${paso.columna}`);
      const celdaEl = document.getElementById(`celda-${paso.desde}-${paso.columna}`);
      if (colEl) colEl.classList.add('columna-activa');
      if (celdaEl) {
        celdaEl.classList.add(paso.esRechazo ? 'celda-activa-error' : 'celda-activa');
        if (vistaActual === 'matriz') {
          celdaEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }
    }
  }

  // Terminal de logs
  function escribirLog(html) {
    const linea = document.createElement('div');
    linea.className = 'linea-log';
    linea.innerHTML = html;
    terminalLogs.appendChild(linea);
    terminalLogs.scrollTop = terminalLogs.scrollHeight;
  }

  function escribirSeparador() {
    escribirLog('<span class="log-sep">────────────────────────────────────</span>');
  }

  function mostrarBienvenidaTerminal() {
    terminalLogs.innerHTML = '';
    escribirLog('<span class="log-tenue">Listo. Ingresa una secuencia y presiona <strong>Ejecutar</strong> o <strong>Paso</strong>.</span>');
    escribirLog('<span class="log-tenue">Secuencias oficiales de Scorpion (MK9):</span>');
    Object.values(datosAfd.rematesPorEstado).forEach(remate => {
      escribirLog(
        `<span class="log-simbolo">${remate.secuencia}</span> <span class="log-tenue">· ${remate.nombre} (${remate.distancia})</span>`
      );
    });
    escribirLog('<span class="log-tenue">Cualquier secuencia incompleta, sobrante o fuera de Σ será rechazada.</span>');
  }

  // Tira dinámica de comandos
  function construirTira(cadena) {
    const limpia = cadena.toUpperCase().trim();
    contenedorTira.innerHTML = '';

    if (!limpia) {
      contenedorTira.innerHTML = '<span class="tira-vacia">Ingresa una secuencia con el teclado o los botones superiores...</span>';
      return;
    }

    for (let i = 0; i < limpia.length; i++) {
      const simbolo = limpia[i];
      const info = datosAfd.infoSimbolos[simbolo];
      const casilla = document.createElement('div');
      casilla.className = 'casilla-simbolo';
      casilla.id = `casilla-${i}`;
      casilla.innerHTML = `
        <span class="simbolo-letra">${escaparHtml(simbolo)}</span>
        <span class="simbolo-icono">${info ? info.icono : '∉Σ'}</span>
      `;
      contenedorTira.appendChild(casilla);
    }
  }

  function actualizarTira() {
    const longitud = motor.cadena.length;
    for (let i = 0; i < longitud; i++) {
      const casilla = document.getElementById(`casilla-${i}`);
      if (!casilla) continue;

      casilla.className = 'casilla-simbolo';

      if (motor.terminado && motor.aceptada) {
        casilla.classList.add('aceptada');
        continue;
      }

      const paso = motor.historial[i];
      if (!paso) continue;

      if (paso.esRechazo && !paso.yaEstabaEnRechazo) {
        casilla.classList.add('error');
      } else if (paso.yaEstabaEnRechazo) {
        casilla.classList.add('atrapada');
      } else if (i === motor.posicion - 1 && !motor.terminado) {
        casilla.classList.add('activa');
      } else {
        casilla.classList.add('procesada');
      }
    }
  }

  // Barra inferior
  function actualizarBarraInferior() {
    if (!simulacionIniciada) {
      barraEstado.textContent = '—';
      barraPosicion.textContent = '—';
      barraDescripcion.textContent = '—';
      barraResultado.textContent = '—';
      barraResultado.className = '';
      return;
    }

    barraEstado.textContent = motor.obtenerNombreEstado(motor.estadoActual);
    barraPosicion.textContent = `${motor.posicion} / ${motor.cadena.length}`;
    barraDescripcion.textContent = datosAfd.descripcionesEstado[motor.estadoActual] || '—';

    if (!motor.terminado) {
      barraResultado.textContent = 'Procesando…';
      barraResultado.className = '';
    } else if (motor.aceptada) {
      barraResultado.textContent = `✓ Aceptada (${motor.remateDetectado.nombre})`;
      barraResultado.className = 'ok';
    } else {
      barraResultado.textContent = '✗ Rechazada';
      barraResultado.className = 'err';
    }
  }

  // Inicio y cierre de simulación
  function iniciarSimulacion(cadena) {
    motor.reiniciar(cadena);
    simulacionIniciada = true;
    construirTira(motor.cadena);
    limpiarResaltadoMatriz();

    escribirSeparador();
    escribirLog('<span class="log-acento">▶ Simulación iniciada</span>');
    escribirLog(`<span class="log-tenue">Cadena: </span><span class="log-simbolo">${escaparHtml(motor.cadena)}</span> <span class="log-tenue">(${motor.cadena.length} símbolos)</span>`);
    escribirLog(`<span class="log-tenue">Estado inicial: </span><span class="log-acento">${motor.obtenerNombreEstado(motor.estadoActual)}</span>`);
    actualizarBarraInferior();
    grafo.dibujar();
  }

  function mostrarVeredictoFinal() {
    escribirSeparador();
    const nombreFinal = motor.obtenerNombreEstado(motor.estadoActual);
    escribirLog(`<span class="log-tenue">Estado final alcanzado: </span><span class="log-acento">${nombreFinal}</span>`);

    if (motor.aceptada && motor.remateDetectado) {
      escribirLog(
        `<span class="caja-aceptada">✓ ACEPTADA — ${motor.remateDetectado.nombre} (${motor.remateDetectado.secuencia}) · ${motor.remateDetectado.distancia}</span>`
      );
    } else {
      const motivo = motor.estadoActual === datosAfd.estadoRechazo
        ? 'la cadena cayó en el estado sumidero Q_Reject'
        : `el estado ${nombreFinal} no pertenece al conjunto de aceptación F`;
      escribirLog(`<span class="caja-rechazada">✗ RECHAZADA — ${motivo}</span>`);
    }

    actualizarTira();
    actualizarBarraInferior();
    grafo.dibujar();
    configurarBotones();
  }

  function ejecutarPasoIndividual(alTerminar) {
    if (motor.terminado) {
      if (alTerminar) alTerminar(false);
      return;
    }

    const paso = motor.siguientePaso();
    if (!paso) {
      mostrarVeredictoFinal();
      if (alTerminar) alTerminar(false);
      return;
    }

    const nombreDesde = motor.obtenerNombreEstado(paso.desde);
    const nombreHacia = motor.obtenerNombreEstado(paso.hacia);
    const simboloSeguro = escaparHtml(paso.simbolo);

    escribirSeparador();
    escribirLog(`<span class="log-tenue">Paso ${paso.indice + 1}: </span><span class="log-acento">${nombreDesde}</span> <span class="log-tenue">leyó</span> <span class="log-simbolo">${simboloSeguro}</span>`);

    if (paso.fueraAlfabeto) {
      escribirLog(`<span class="log-error">⚠ Símbolo '${simboloSeguro}' fuera del alfabeto Σ → ${nombreHacia}</span>`);
    } else if (paso.esRechazo && !paso.yaEstabaEnRechazo) {
      escribirLog(`<span class="log-error">δ(${nombreDesde}, ${simboloSeguro}) = matriz[${paso.desde}][${paso.columna}] → ${nombreHacia}</span>`);
    } else if (paso.yaEstabaEnRechazo) {
      escribirLog(`<span class="log-error">δ(${nombreDesde}, ${simboloSeguro}) = matriz[${paso.desde}][${paso.columna}] → ${nombreHacia} (atrapado)</span>`);
    } else {
      escribirLog(`<span class="log-tenue">Consulta: </span><span class="log-transicion">δ(${nombreDesde}, ${simboloSeguro}) = matriz[${paso.desde}][${paso.columna}] → ${nombreHacia}</span>`);
    }

    resaltarMatriz(paso);
    actualizarTira();
    actualizarBarraInferior();

    const velocidad = obtenerVelocidad();
    const finalizarPaso = () => {
      grafo.dibujar();
      if (motor.terminado) {
        mostrarVeredictoFinal();
        if (alTerminar) alTerminar(false);
      } else {
        configurarBotones();
        if (alTerminar) alTerminar(true);
      }
    };

    if (velocidad < 150 || vistaActual !== 'diagrama') {
      finalizarPaso();
    } else {
      grafo.animarTransicion(paso, velocidad * 0.65, finalizarPaso);
    }
  }

  async function ejecutarTodo() {
    if (ejecutando) return;
    const cadena = entradaCadena.value.toUpperCase().trim();
    if (!cadena) {
      escribirLog('<span class="log-error">Ingresa una secuencia antes de ejecutar.</span>');
      return;
    }

    if (simulacionIniciada) {
      reiniciarEstadoInterno();
    }

    const tokenActual = ++idEjecucion;
    ejecutando = true;
    configurarBotones();
    iniciarSimulacion(cadena);

    let continuar = true;
    while (continuar && ejecutando && tokenActual === idEjecucion) {
      await new Promise(resolver => {
        ejecutarPasoIndividual(debeSeguir => {
          continuar = debeSeguir;
          resolver();
        });
      });
      if (continuar && ejecutando && tokenActual === idEjecucion) {
        await esperar(obtenerVelocidad());
      }
    }

    if (tokenActual === idEjecucion) {
      ejecutando = false;
      configurarBotones();
    }
  }

  function pasoAdelante() {
    if (ejecutando || motor.terminado) return;
    const cadena = entradaCadena.value.toUpperCase().trim();
    if (!cadena) {
      escribirLog('<span class="log-error">Ingresa una secuencia antes de avanzar.</span>');
      return;
    }

    if (!simulacionIniciada) {
      iniciarSimulacion(cadena);
    }
    ejecutarPasoIndividual(null);
  }

  function reiniciarEstadoInterno() {
    idEjecucion++;
    ejecutando = false;
    simulacionIniciada = false;
    grafo.detenerAnimacion();
    grafo.limpiarSeleccion();
    motor.reiniciar('');
    limpiarResaltadoMatriz();
  }

  function reiniciarSimulacion() {
    reiniciarEstadoInterno();
    construirTira(entradaCadena.value);
    actualizarBarraInferior();
    mostrarBienvenidaTerminal();
    grafo.dibujar();
    configurarBotones();
  }

  function cambiarPestana(nuevaVista) {
    vistaActual = nuevaVista;
    botonesPestana.forEach(btn => btn.classList.toggle('activa', btn.dataset.vista === nuevaVista));
    vistasPanel.forEach(panel => panel.classList.toggle('activa', panel.id === `vista-${nuevaVista}`));

    if (nuevaVista === 'diagrama') {
      ayudaVisualizador.textContent = 'Rueda: zoom · Arrastrar: mover · Clic: inspeccionar · Doble clic: ajustar';
      grafo.ajustarVista();
    } else {
      ayudaVisualizador.textContent = 'Filas: estados (Q0..Q19, Q_Reject) · Columnas: alfabeto Σ';
    }
  }

  function alModificarEntrada() {
    entradaCadena.value = entradaCadena.value.toUpperCase();
    if (simulacionIniciada || ejecutando) {
      reiniciarEstadoInterno();
      actualizarBarraInferior();
      grafo.dibujar();
      configurarBotones();
    }
    construirTira(entradaCadena.value);
  }

  // Eventos de controles principales
  btnEjecutar.addEventListener('click', ejecutarTodo);
  btnPaso.addEventListener('click', pasoAdelante);
  btnReiniciar.addEventListener('click', reiniciarSimulacion);

  entradaCadena.addEventListener('input', alModificarEntrada);
  entradaCadena.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') ejecutarTodo();
  });

  // Pad virtual y combos rápidos
  botonesTecla.forEach(btn => {
    btn.addEventListener('click', () => {
      if (entradaCadena.value.length >= entradaCadena.maxLength) return;
      entradaCadena.value += btn.dataset.simbolo;
      alModificarEntrada();
    });
  });

  btnBorrarUltimo.addEventListener('click', () => {
    entradaCadena.value = entradaCadena.value.slice(0, -1);
    alModificarEntrada();
  });

  botonesCombo.forEach(btn => {
    btn.addEventListener('click', () => {
      entradaCadena.value = btn.dataset.cadena;
      alModificarEntrada();
    });
  });

  // Pestañas y controles del grafo
  botonesPestana.forEach(btn => {
    btn.addEventListener('click', () => cambiarPestana(btn.dataset.vista));
  });

  document.getElementById('btn-acercar').addEventListener('click', () => grafo.acercarAlejar(1.22));
  document.getElementById('btn-alejar').addEventListener('click', () => grafo.acercarAlejar(0.82));
  document.getElementById('btn-ajustar').addEventListener('click', () => grafo.ajustarVista());

  window.addEventListener('resize', () => {
    if (vistaActual === 'diagrama') grafo.ajustarVista();
  });

  // Inicialización
  construirTablaMatriz();
  reiniciarSimulacion();
  grafo.ajustarVista();
  setTimeout(() => grafo.ajustarVista(), 200);
})();