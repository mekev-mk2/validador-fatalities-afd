# Validador de Fatalities — Scorpion (MK9) · AFD

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F59E0B?style=for-the-badge&logo=javascript&logoColor=0D0E11)
![Modelo](https://img.shields.io/badge/AFD-Matriz%2021x7-14161B?style=for-the-badge&labelColor=F59E0B)

Aplicación web interactiva que implementa un **Autómata Finito Determinista (AFD)** bajo el **modelo matricial** para validar en tiempo real las secuencias oficiales de Fatalities de **Scorpion** en *Mortal Kombat 9*.


## Definición formal del AFD

El autómata se define mediante la 5-tupla $M = (\Sigma, Q, s, F, \delta)$:

- **Expresión regular:** $L = \{(FDFY \mid BFBA \mid DUUY \mid FUUX \mid DBFDY)\}$
- **Alfabeto ($\Sigma$):** $\{F, B, D, U, X, Y, A\}$
- **Estados ($Q$):** $\{Q_0, Q_1, \dots, Q_{19}, Q_{Reject}\}$ (21 estados en total)
- **Estado inicial ($s$):** $Q_0$
- **Estados de aceptación ($F$):** $\{Q_4, Q_8, Q_{12}, Q_{15}, Q_{19}\}$

### Secuencias válidas reconocidas

| Fatality | Secuencia | Controles equivalentes | Estado final | Distancia |
| :--- | :---: | :---: | :---: | :--- |
| **Split Decision** | `FDFY` | `→ ↓ → Y` | `Q4` | Cerca del oponente |
| **Nether-Gate** | `BFBA` | `← → ← A` | `Q8` | Cerca del oponente |
| **Toasty!** | `DUUY` | `↓ ↑ ↑ Y` | `Q12` | Distancia de salto |
| **Stage Fatality** | `FUUX` | `→ ↑ ↑ X` | `Q15` | Cerca (según escenario) |
| **Babality** | `DBFDY` | `↓ ← → ↓ Y` | `Q19` | Lejos del oponente |

---

## Estructura del proyecto

El proyecto está construido con HTML, CSS y JavaScript puro (sin dependencias ni pasos de compilación), organizado en módulos con responsabilidades separadas:

```text
validador-fatalities-afd/
├── index.html                        # Estructura principal, pestañas, pad virtual y terminal
├── README.md                         # Documentación del repositorio
└── assets/
    ├── css/
    │   └── styles.css                # Tema oscuro minimalista (paleta Scorpion) y diseño responsivo
    └── js/
        ├── datosAfd.js               # 5-tupla formal, metadatos de remates y matriz de transiciones 21×7
        ├── motorAfd.js               # Motor matricial puro desacoplado de la interfaz (DOM)
        ├── renderizadorGrafo.js      # Dibujo del árbol de 5 ramas y Q_Reject en HTML5 Canvas
        └── controladorInterfaz.js    # Control de eventos, tabla matricial reactiva, tira y logs