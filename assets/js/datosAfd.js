const r = 20; // Índice del estado de rechazo (Q_Reject)

const datosAfd = {
  alfabeto: ['F', 'B', 'D', 'U', 'X', 'Y', 'A'],

  mapaColumnas: {
    F: 0,
    B: 1,
    D: 2,
    U: 3,
    X: 4,
    Y: 5,
    A: 6
  },

  infoSimbolos: {
    F: { icono: '→', nombre: 'Adelante' },
    B: { icono: '←', nombre: 'Atrás' },
    D: { icono: '↓', nombre: 'Abajo' },
    U: { icono: '↑', nombre: 'Arriba' },
    X: { icono: 'X', nombre: 'Botón X' },
    Y: { icono: 'Y', nombre: 'Botón Y' },
    A: { icono: 'A', nombre: 'Botón A' }
  },

  estadoInicial: 0,
  estadoRechazo: r,
  estadosFinales: [4, 8, 12, 15, 19],
  totalEstados: 21,

  // Matriz de transiciones 21x7: matrizTransicion[estadoActual][columnaSimbolo]
  // Columnas:      F   B   D   U   X   Y   A
  matrizTransicion: [
    /* Q0  */ [ 1,  5,  9,  r,  r,  r,  r],
    /* Q1  */ [ r,  r,  2, 13,  r,  r,  r],
    /* Q2  */ [ 3,  r,  r,  r,  r,  r,  r],
    /* Q3  */ [ r,  r,  r,  r,  r,  4,  r],
    /* Q4  */ [ r,  r,  r,  r,  r,  r,  r],
    /* Q5  */ [ 6,  r,  r,  r,  r,  r,  r],
    /* Q6  */ [ r,  7,  r,  r,  r,  r,  r],
    /* Q7  */ [ r,  r,  r,  r,  r,  r,  8],
    /* Q8  */ [ r,  r,  r,  r,  r,  r,  r],
    /* Q9  */ [ r, 16,  r, 10,  r,  r,  r],
    /* Q10 */ [ r,  r,  r, 11,  r,  r,  r],
    /* Q11 */ [ r,  r,  r,  r,  r, 12,  r],
    /* Q12 */ [ r,  r,  r,  r,  r,  r,  r],
    /* Q13 */ [ r,  r,  r, 14,  r,  r,  r],
    /* Q14 */ [ r,  r,  r,  r, 15,  r,  r],
    /* Q15 */ [ r,  r,  r,  r,  r,  r,  r],
    /* Q16 */ [17,  r,  r,  r,  r,  r,  r],
    /* Q17 */ [ r,  r, 18,  r,  r,  r,  r],
    /* Q18 */ [ r,  r,  r,  r,  r, 19,  r],
    /* Q19 */ [ r,  r,  r,  r,  r,  r,  r],
    /* QR  */ [ r,  r,  r,  r,  r,  r,  r]
  ],

  rematesPorEstado: {
    4:  { nombre: 'Split Decision', secuencia: 'FDFY',  distancia: 'Cerca del oponente' },
    8:  { nombre: 'Nether-Gate',    secuencia: 'BFBA',  distancia: 'Cerca del oponente' },
    12: { nombre: 'Toasty!',        secuencia: 'DUUY',  distancia: 'Distancia de salto' },
    15: { nombre: 'Stage Fatality', secuencia: 'FUUX',  distancia: 'Cerca (depende del escenario)' },
    19: { nombre: 'Babality',       secuencia: 'DBFDY', distancia: 'Lejos del oponente' }
  },

  descripcionesEstado: {
    0:  'Estado inicial — esperando primer comando (F, B o D)',
    1:  'Rama F_ — esperando D (Split Decision) o U (Stage Fatality)',
    2:  'Secuencia FD_ — esperando F',
    3:  'Secuencia FDF_ — esperando Y para completar Split Decision',
    4:  'Aceptación — Split Decision (FDFY)',
    5:  'Rama B_ — esperando F (Nether-Gate)',
    6:  'Secuencia BF_ — esperando B',
    7:  'Secuencia BFB_ — esperando A para completar Nether-Gate',
    8:  'Aceptación — Nether-Gate (BFBA)',
    9:  'Rama D_ — esperando U (Toasty!) o B (Babality)',
    10: 'Secuencia DU_ — esperando U',
    11: 'Secuencia DUU_ — esperando Y para completar Toasty!',
    12: 'Aceptación — Toasty! (DUUY)',
    13: 'Secuencia FU_ — esperando U',
    14: 'Secuencia FUU_ — esperando X para completar Stage Fatality',
    15: 'Aceptación — Stage Fatality (FUUX)',
    16: 'Secuencia DB_ — esperando F',
    17: 'Secuencia DBF_ — esperando D',
    18: 'Secuencia DBFD_ — esperando Y para completar Babality',
    19: 'Aceptación — Babality (DBFDY)',
    20: 'Estado sumidero (Q_Reject) — secuencia inválida'
  }
};