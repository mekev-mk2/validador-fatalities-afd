class MotorAfd {
  constructor(datos) {
    this.datos = datos;
    this.reiniciar('');
  }

  reiniciar(cadena = '') {
    this.cadena = cadena.toUpperCase().trim();
    this.estadoActual = this.datos.estadoInicial;
    this.posicion = 0;
    this.historial = [];
    this.terminado = false;
    this.aceptada = false;
    this.remateDetectado = null;
  }

  obtenerNombreEstado(indice) {
    return indice === this.datos.estadoRechazo ? 'Q_Reject' : `Q${indice}`;
  }

  siguientePaso() {
    if (this.terminado) return null;

    if (this.cadena.length === 0) {
      this.terminado = true;
      this.aceptada = this.datos.estadosFinales.includes(this.estadoActual);
      return null;
    }

    const simbolo = this.cadena[this.posicion];
    const estadoOrigen = this.estadoActual;
    const columna = this.datos.mapaColumnas[simbolo];
    const fueraAlfabeto = columna === undefined;

    const estadoDestino = fueraAlfabeto
      ? this.datos.estadoRechazo
      : this.datos.matrizTransicion[estadoOrigen][columna];

    const paso = {
      indice: this.posicion,
      simbolo,
      columna: fueraAlfabeto ? -1 : columna,
      desde: estadoOrigen,
      hacia: estadoDestino,
      fueraAlfabeto,
      esRechazo: estadoDestino === this.datos.estadoRechazo,
      yaEstabaEnRechazo: estadoOrigen === this.datos.estadoRechazo
    };

    this.historial.push(paso);
    this.estadoActual = estadoDestino;
    this.posicion++;

    if (this.posicion >= this.cadena.length) {
      this.terminado = true;
      this.aceptada = this.datos.estadosFinales.includes(this.estadoActual);
      this.remateDetectado = this.aceptada
        ? this.datos.rematesPorEstado[this.estadoActual]
        : null;
    }

    return paso;
  }

  evaluarCompleta(cadena) {
    this.reiniciar(cadena);
    while (!this.terminado) {
      this.siguientePaso();
    }
    return {
      cadena: this.cadena,
      aceptada: this.aceptada,
      estadoFinal: this.obtenerNombreEstado(this.estadoActual),
      remate: this.remateDetectado,
      pasos: this.historial
    };
  }
}