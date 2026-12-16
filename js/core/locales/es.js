// es.js — el español de la app (de España, en el registro de un gimnasio o un
// club de triatlón, no de un manual). Mismas claves que en.js; los términos
// dudosos están en docs/i18n/REVIEW.md.

const es = {};

es.app = {
  "storageBlocked": "El almacenamiento está bloqueado (¿modo privado?). Tus datos solo se guardan en memoria y se perderán al cerrar esta pestaña.",
  "title": "Sprint Ville",
  "description": "Sprint Ville: un pueblo que crece cada vez que entrenas.",
  "noscript": "Sprint Ville necesita JavaScript activado."
};

es.nav = {
  "home": "Inicio",
  "shop": "Tienda",
  "ranks": "Ranking",
  "chat": "Chat",
  "journal": "Diario",
  "profile": "Perfil",
  "views": "Secciones",
  "notifications": "Notificaciones",
  "accountLevel": "Nivel de la cuenta",
  "openProfile": "Abrir perfil",
  "addSession": "Añadir una sesión",
  "chatUnread": {
    "one": "Chat, {n} sin leer",
    "other": "Chat, {n} sin leer"
  },
  "accountLevelFull": "Nivel de cuenta {level}, te faltan {toNext} XP para el siguiente"
};

es.sport = {
  "run": "Correr",
  "bike": "Bici",
  "swim": "Natación",
  "gym": "Gimnasio",
  "brick": "Brick",
  "mobility": "Movilidad",
  "other": "Otro",
  "cycling": "Ciclismo",
  "running": "Correr",
  "swimming": "Natación"
};

es.intensity = {
  "easy": "Suave",
  "steady": "Constante",
  "moderate": "Moderado",
  "threshold": "Umbral",
  "vo2": "VO₂",
  "quality": "Calidad",
  "race": "Competición",
  "work": "Trabajo"
};

es.date = {
  "daysShort": [
    "lun",
    "mar",
    "mié",
    "jue",
    "vie",
    "sáb",
    "dom"
  ],
  "days": [
    "lunes",
    "martes",
    "miércoles",
    "jueves",
    "viernes",
    "sábado",
    "domingo"
  ],
  "dayLetters": [
    "L",
    "M",
    "X",
    "J",
    "V",
    "S",
    "D"
  ],
  "months": [
    "ene",
    "feb",
    "mar",
    "abr",
    "may",
    "jun",
    "jul",
    "ago",
    "sept",
    "oct",
    "nov",
    "dic"
  ],
  "shortLabel": "{day} {date} {month}",
  "today": "Hoy",
  "yesterday": "Ayer",
  "tomorrow": "Mañana",
  "now": "ahora",
  "minAgo": "{n} min",
  "hourAgo": "{n} h"
};

es.ui = {
  "minLong": "{n} min",
  "hrZone": "Zona FC",
  "viewSession": "Ver sesión",
  "startWorkout": "Empezar entreno",
  "sessionsDone": "{done} / {goal} sesiones hechas",
  "packRemove": "Quitar {item}",
  "packEmpty": "Todavía no hay nada",
  "packAddPh": "Añadir algo…",
  "packAddAria": "Añadir a la bolsa",
  "add": "Añadir",
  "fuelTitle": "Recordatorio de avituallamiento",
  "fuelText": "Practica 60–90 g de hidratos/h",
  "vsPlan": "/ {planned} previsto",
  "actual": {
    "distance": "Distancia",
    "time": "Tiempo",
    "avgHr": "FC media",
    "avgPower": "Potencia media",
    "cadence": "Cadencia",
    "elevation": "Desnivel",
    "calories": "Calorías",
    "rpe": "RPE"
  },
  "viewOnStrava": "Ver en Strava ↗",
  "actualTitle": "Lo que hiciste",
  "logActual": "Apunta el resultado real",
  "fieldAvgHr": "FC media",
  "zoneTitle": "Zona de frecuencia cardiaca {n}",
  "sessionBlock": "Sesión",
  "noLevels": "Aún no hay niveles para este deporte.",
  "zoomLevel": "Ampliar nivel {n}",
  "levelAlt": "{sport}, nivel {n}",
  "unlockMore": "Completa más sesiones de {sport} para desbloquear el siguiente escenario.",
  "unlockRoom": "Equipa más material de {sport} y construye sus objetos para subir la sala de nivel.",
  "xpToLevel": "{xp} XP para el nivel {next}",
  "sportLevels": "Niveles por deporte",
  "powerBar": "{min} min a {watts} W ({pct}% del FTP)",
  "power": "Potencia",
  "ftpNote": "FTP {ftp} W · ajustado a tu perfil",
  "packing": "Bolsa",
  "tagRace": "Carrera",
  "tagTaper": "Tapering",
  "tagDeload": "Descarga",
  "completed": "Hecha",
  "planned": "Prevista",
  "next": "Siguiente",
  "shareCard": "Compartir tarjeta",
  "edit": "Editar",
  "duplicate": "Duplicar",
  "delete": "Borrar",
  "raceDayBanner": "Día de carrera: {title}. A por ello.",
  "nextEvent": "Próxima carrera: {title} · {date}",
  "aiOffer": "¿Quieres un plan hecho para tus carreras y tu semana?",
  "buildPlan": "Crear mi plan",
  "questsCleared": "Misiones completadas",
  "questsClearedSub": "+{xp} XP hoy · nuevas en {time}",
  "questDone": " (hecha)",
  "noQuests": "Hoy no hay misiones. Planifica una sesión para desbloquear alguna.",
  "dailyQuests": "Misiones del día",
  "resetsAtMidnight": "Se renuevan a medianoche",
  "resetsIn": "Reinicio {time}",
  "todayEyebrow": "{weekday} · hoy",
  "openCalendar": "Abrir tu calendario",
  "calendar": "Calendario",
  "tomorrowLine": "{sport}: {title}",
  "restRecovery": "Día de descanso y recuperación",
  "tomorrow": "Mañana",
  "niceWork": "Buen trabajo, hoy ya has entrenado.",
  "freshDay": "Día nuevo, piernas frescas.",
  "thisWeek": "Esta semana",
  "plan": "Plan",
  "vol": "Vol",
  "int": "Int",
  "volume": "Volumen",
  "intensity": "Intensidad",
  "xBase": "{ratio}× tu base",
  "calibrating": "calibrando",
  "editGoals": "Editar objetivos",
  "hoursUnit": "h",
  "insightPerfect": "Todos los objetivos de la semana cumplidos. Semana perfecta.",
  "insightKm": "Te faltan {n} km para tu objetivo de distancia semanal.",
  "insightHours": "Te quedan {n} horas de entreno para tu objetivo semanal.",
  "insightSessions": {
    "one": "Te falta {n} sesión esta semana para tu objetivo.",
    "other": "Te faltan {n} sesiones esta semana para tu objetivo."
  },
  "today": "Hoy",
  "rest": "Descanso",
  "nextUp": "Lo siguiente",
  "nextUpLine": "Lo siguiente: {title} · {date}",
  "nothingScheduled": "Nada planificado. Toca para añadir una sesión.",
  "done": "Hecha",
  "structuredHint": " · sesión estructurada, toca para ver la serie completa",
  "detailsHint": " · toca para ver detalles",
  "moreToday": {
    "one": "+ {n} sesión más hoy. Míralo en el calendario.",
    "other": "+ {n} sesiones más hoy. Míralo en el calendario."
  },
  "restDay": "Descanso",
  "addSession": "Añadir una sesión",
  "prevWeek": "Semana anterior",
  "nextWeek": "Semana siguiente",
  "profile": "Perfil",
  "zone": {
    "ok": "en la zona buena",
    "high": "alta, ojo con la fatiga",
    "danger": "disparada, levanta el pie",
    "detraining": "baja, hay margen para cargar",
    "unknown": "creando tu base"
  },
  "noRunLastWeek": "La semana pasada no corriste, no hay con qué comparar.",
  "runVolume": "Volumen corriendo {pct}% respecto a la semana pasada ({last}→{now} km).",
  "trainingLoad": "Carga de entrenamiento",
  "acute": "Aguda (7 d)",
  "chronic": "Crónica (semanal)",
  "acwr": "ACWR",
  "acwrLine": "El ratio agudo:crónico está {zone}. Lo ideal, entre 0,8 y 1,3. {runLine}",
  "bodyMetrics": "Datos corporales",
  "weight": "Peso",
  "restingHr": "FC en reposo",
  "sleep": "Sueño",
  "phKg": "kg",
  "phRhr": "FC reposo",
  "phSleep": "horas de sueño",
  "ariaWeight": "Peso en kg",
  "ariaRhr": "FC en reposo",
  "ariaSleep": "Horas de sueño",
  "logToday": "Apuntar hoy",
  "weeklyVolume": "Volumen semanal (8 últimas semanas)",
  "weeklyVolumeNote": "Horas de entreno completado por semana.",
  "disciplineBreakdown": "Reparto por deporte",
  "noSplit": "Completa sesiones para ver tu reparto.",
  "consistency": "Constancia",
  "consistencyLine": "Racha actual {current} · la más larga {longest} días",
  "heatDone": " · hecho",
  "badges": "Insignias",
  "paceRef": "Ritmos y zonas de referencia",
  "planPrinciples": "Principios del plan",
  "totals": {
    "level": "Nivel",
    "totalXp": "XP total",
    "sessions": "Sesiones",
    "hours": "Horas",
    "distance": "Distancia",
    "bestStreak": "Mejor racha"
  },
  "daysShort": "{n} d",
  "raceIn": {
    "one": "{title} en {n} día",
    "other": "{title} en {n} días"
  }
};

es.main = {
  "badgeUnlocked": "Insignia desbloqueada",
  "accountLevel": "Nivel de cuenta {level}",
  "questOne": "Misión completada +{xp} XP",
  "questMany": "{n} misiones completadas +{xp} XP",
  "levelUp": "Subes de nivel",
  "levelAlt": "{sport}, nivel {n}",
  "levelAria": "Nivel {n}",
  "newScenery": " Pronto llega un escenario nuevo.",
  "continue": "Seguir",
  "removed": {
    "one": "{message} · {n} sesión eliminada",
    "other": "{message} · {n} sesiones eliminadas"
  },
  "signOutConfirm": "¿Cerrar sesión? Tus datos se quedan en la nube y en este dispositivo.",
  "stravaConnectFailed": "No se pudo conectar Strava",
  "stravaSync": "Strava: {link} vinculadas, {insert} añadidas",
  "syncFailed": "No se pudo sincronizar",
  "stravaDisconnected": "Strava desconectado",
  "disconnectFailed": "No se pudo desconectar",
  "deleteRoutine": "¿Borrar la rutina «{name}»? Las sesiones que ya hiciste se quedan.",
  "nothingToClear": "No hay nada que borrar: no tienes sesiones planificadas por delante.",
  "clearConfirm": {
    "one": "¿Borrar {n} sesión planificada a partir de hoy?\n\nLas sesiones hechas y grabadas se mantienen.",
    "other": "¿Borrar {n} sesiones planificadas a partir de hoy?\n\nLas sesiones hechas y grabadas se mantienen."
  },
  "futureCleared": "Entrenos futuros borrados",
  "planEmpty": "Tu plan ya está vacío. Crea uno nuevo abajo.",
  "resetConfirm": {
    "one": "¿Reiniciar tu plan de entreno?\n\nSe borra {n} sesión planificada, pasada o futura. Tu historial hecho y grabado, la XP, los niveles y las insignias se mantienen.",
    "other": "¿Reiniciar tu plan de entreno?\n\nSe borran las {n} sesiones planificadas, pasadas y futuras. Tu historial hecho y grabado, la XP, los niveles y las insignias se mantienen."
  },
  "planReset": "Plan reiniciado",
  "duplicated": "Sesión duplicada",
  "deleteConfirm": "¿Borrar esta sesión?",
  "deleted": "Sesión borrada",
  "metricsLogged": "Datos de hoy apuntados",
  "noTomorrow": "Mañana no hay ninguna sesión a la que añadirlo.",
  "settings": "Ajustes",
  "sound": "Efectos de sonido",
  "reduceMotion": "Reducir movimiento",
  "units": "Unidades",
  "metric": "Métrico (km)",
  "imperial": "Imperial (mi)",
  "weekStarts": "La semana empieza el",
  "monday": "Lunes",
  "sunday": "Domingo",
  "language": "Idioma",
  "backup": "Copia de seguridad",
  "backupSignedIn": "Sesión iniciada. Tus datos se sincronizan solos entre dispositivos. Puedes exportar e importar igualmente para tener una copia sin conexión.",
  "backupLocal": "Los datos se guardan <b>en este navegador, en este dispositivo</b> (localStorage). <b>No</b> se sincronizan entre el móvil y el portátil. Inicia sesión arriba, o exporta e importa para pasarlos.",
  "export": "Exportar",
  "import": "Importar",
  "calendarFile": "Archivo de calendario",
  "install": "Instalar la app",
  "trainingPlan": "Plan de entreno",
  "ftp": "FTP en bici (vatios)",
  "plannedCount": {
    "one": "{n} sesión planificada en tu calendario ({upcoming} a partir de hoy).",
    "other": "{n} sesiones planificadas en tu calendario ({upcoming} a partir de hoy)."
  },
  "clearFuture": "Borrar lo futuro",
  "resetPlan": "Reiniciar el plan",
  "clearNote": "Borrar lo futuro solo quita las sesiones que vienen; reiniciar quita todo el plan, pasado y futuro. Las sesiones hechas y grabadas se mantienen siempre, así que tu XP, niveles e insignias están a salvo.",
  "routines": "Rutinas",
  "noRoutines": "Aún no tienes rutinas. Abre una sesión de gimnasio y toca «Guardar como rutina».",
  "packingPresets": "Bolsa por deporte",
  "presetPh": "cosa, cosa, …",
  "dangerZone": "Zona peligrosa",
  "reseed": "Reiniciar y recargar el plan",
  "done": "Hecho",
  "reseedConfirm": "¿Reiniciarlo todo y volver a cargar el plan original? Perderás el progreso apuntado.",
  "reseeded": "Copia exportada y plan recargado",
  "imported": "Datos importados",
  "importFailed": "No se pudo importar: ese archivo no es una copia de Sprint Ville.",
  "exported": "Copia exportada",
  "calExported": "Calendario exportado",
  "goalsAria": "Editar objetivos semanales",
  "goalsTitle": "Objetivos semanales",
  "goalSessions": "Sesiones planificadas",
  "goalKm": "Distancia / volumen (km)",
  "goalHours": "Horas de entreno",
  "saveGoals": "Guardar objetivos",
  "goalsUpdated": "Objetivos actualizados",
  "newRecord": "Nuevo récord · {name}: {prs}",
  "newRecordHead": "Nuevo récord · {name}",
  "levelsAria": "Niveles de {sport}",
  "levels": "Niveles",
  "artwork": "Ilustración del nivel",
  "stravaAuto": "Strava: {link} vinculadas · {insert} importadas",
  "signedIn": "Sesión iniciada",
  "yourAccount": "tu cuenta",
  "signOut": "Cerrar sesión",
  "signInSync": "Inicia sesión para sincronizar",
  "connectStrava": "Conectar Strava",
  "syncNow": "Sincronizar ya",
  "disconnect": "Desconectar",
  "poweredByStrava": "Powered by Strava",
  "account": "Cuenta",
  "syncPrompt": "Inicia sesión para sincronizar el móvil y el portátil.",
  "signIn": "Iniciar sesión",
  "dismiss": "Cerrar",
  "strava": {
    "connected": "Strava conectado",
    "denied": "Conexión con Strava cancelada",
    "error": "No se pudo conectar con Strava",
    "auth_failed": "No se pudo conectar. Inicia sesión primero."
  },
  "welcome": {
    "aria": "Bienvenido a Sprint Ville",
    "coachAlt": "Tu entrenador",
    "coachT": "Te presento a tu entrenador",
    "coachB": "Tu entreno lucha por ti. Los entrenos grabados dan XP, completan misiones y suman en las batallas.",
    "plusT": "Hazlo a tu manera",
    "plusB": "Toca el botón + para añadir una sesión cualquier día, con series, ejercicios y lista para la bolsa.",
    "installT": "Añádela a la pantalla de inicio",
    "installB": "Instala Sprint Ville y tendrás una app a pantalla completa que funciona sin conexión en el gimnasio. Inicia sesión para sincronizar tus dispositivos.",
    "skip": "Saltar",
    "next": "Siguiente",
    "start": "A entrenar"
  }
};

es.lang = {
  "label": "Idioma",
  "en": "Inglés",
  "es": "Español"
};

es.pg = {
  "athlete": "Atleta",
  "sceneAlt": "Escenario de {sport}, nivel {n}",
  "charAlt": "Personaje de {sport}, nivel {n}",
  "sportGroup": "Deporte",
  "levelN": "Nivel {n}",
  "levelSeeAll": "Nivel {n}: ver todos los niveles",
  "toLevel": "{pct}% para el nivel {n}",
  "xpLine": "{into} / {span} XP · faltan {toNext} para el NV {next}",
  "openProfile": "Abrir perfil",
  "ageNew": "Nueva",
  "ageDays": "{n} d",
  "ageMonths": "{n} m",
  "ageYears": "{n} a",
  "calTitle": {
    "one": "{date} · {n} sesión",
    "other": "{date} · {n} sesiones"
  },
  "act1": "1 actividad",
  "act2": "2 actividades",
  "act3": "3+ actividades",
  "fromStrava": "Importada de Strava",
  "activitySummary": "Resumen de actividad",
  "strainCalibrating": "Calibrando",
  "strainBelow": "Por debajo",
  "strainAbove": "Por encima",
  "strainOn": "En su punto",
  "strain": "Carga y esfuerzo",
  "cupAria": {
    "earned": "{name}: conseguido",
    "locked": "{name}: bloqueado"
  },
  "trophies": "Vitrina de trofeos",
  "trophyTap": "Toca un trofeo para ver cómo se consigue.",
  "earned": "Conseguido",
  "locked": "Bloqueado",
  "status": {
    "Calibrating": "Calibrando",
    "Detraining": "Desentrenando",
    "Maintaining": "Manteniendo",
    "Productive": "Productivo",
    "Peaking": "En pico",
    "Fatigued": "Fatigado"
  },
  "cardioLoad": "Carga cardio",
  "accountSync": "Cuenta y sincronización",
  "signedIn": "Sesión iniciada",
  "syncing": "Sincronizando entre dispositivos",
  "allSettings": "Todos los ajustes",
  "noCompleted": "Aún no has completado ninguna sesión.",
  "activityHistory": "Historial de actividad",
  "backToFitness": "Volver a forma física",
  "activity": "Actividad",
  "history": "Historial",
  "questXp": "{xp} XP de misiones",
  "level": "Nivel",
  "workouts": "Entrenos",
  "streak": "Racha",
  "accountAge": "Antigüedad",
  "hours": "Horas",
  "overallLevel": "Nivel general",
  "fitnessDash": "Panel de forma física",
  "fitness": "Mi forma",
  "changePhoto": "Cambiar foto de perfil",
  "athleteProfile": "Perfil del atleta",
  "loadingAthlete": "Cargando datos del atleta…",
  "theirLevels": "Sus niveles por deporte",
  "athleteFailed": "No se pudo cargar este atleta. Revisa tu conexión.",
  "swipeHint": "Desliza o usa las flechas para ver sus otros deportes",
  "cardioFoot": "{from} – {to} · franja = tu zona de carga segura",
  "cardioBreakdown": "Reparto por estado cardio",
  "daysN": "{n} d",
  "xpGear": "+{n} XP de material y geles (solo tus niveles)"
};

es.coach = {
  "zone": {
    "1": "Zona 1: casi sin esfuerzo, respirando por la nariz.",
    "2": "Zona 2: deberías poder ir charlando todo el rato.",
    "3": "Zona 3: constante y honesto, hablando a ratos.",
    "4": "Zona 4: umbral. Duro pero controlado, sin tirones.",
    "5": "Zona 5: corto e intenso. Recupera del todo entre series."
  },
  "intensity": {
    "easy": "Suave de verdad. Los días suaves hacen que los duros funcionen.",
    "steady": "Coge un ritmo que pudieras mantener durante horas.",
    "moderate": "Exigente pero llevadero. Fluido y relajado.",
    "threshold": "Justo en el límite: duro, pero nunca descontrolado.",
    "quality": "Calidad antes que cantidad. Clava cada serie y para.",
    "vo2": "Esfuerzos grandes, recuperaciones completas. Empieza la primera serie un pelín suave.",
    "race": "Día de carrera. Confía en el entreno y dosifica el primer tercio."
  },
  "opener": {
    "run": "Toca correr.",
    "bike": "Toca bici.",
    "swim": "Al agua.",
    "gym": "Sesión de gimnasio.",
    "brick": "Día de brick: bici y directo a correr.",
    "mobility": "Trabajo de movilidad.",
    "other": "Sesión en la pizarra."
  },
  "raceCue": {
    "run": "Sal más lento de lo que te pide el cuerpo, asiéntate en el segundo tercio y vacía el depósito en el último.",
    "bike": "Rueda con tus números, no a rueda de nadie. Come pronto y bebe a menudo.",
    "swim": "Busca agua limpia, brazada larga y orienta cada seis. Ir tranquilo es ir rápido.",
    "brick": "Nada tranquilo, rueda con cabeza, corre con orgullo. Come pronto en la bici, lo agradecerás corriendo.",
    "gym": "Calienta bien, empieza con un levantamiento que dominas y luego a por todas.",
    "other": "Dosifica el primer tercio, come pronto y acaba fuerte."
  },
  "raceOpeners": [
    "Día de carrera: {race}.",
    "Ya está aquí. {race}.",
    "{race}. Para esto has entrenado."
  ],
  "raceClosers": [
    "Cada sesión que has apuntado está hoy en tus piernas.",
    "Hoy nada nuevo: el mismo desayuno, la misma ropa, el mismo tú.",
    "Sonríe en los momentos duros. Te has ganado estar aquí."
  ],
  "race": "Carrera",
  "raceDone": "{race}: hecho. Diga lo que diga el reloj, saliste y terminaste. Orgulloso de ti.",
  "raceEve": "{race} es mañana. Prepara la ropa, come lo de siempre y acuéstate pronto. El trabajo duro ya está hecho.",
  "verified": "Verificada en Strava. Esa cuenta. Recupera bien.",
  "markedDone": "Marcada como hecha. Vincúlala en Strava para que cuente.",
  "mainSet": "{opener} Parte principal: {main}.",
  "allCleared": "Misiones completadas. Descansa, mañana a la misma hora.",
  "inARow": "{n} días seguidos. Sigue sumando.",
  "sessionVerified": "Sesión verificada. Mira lo que queda en la pizarra.",
  "restDay": "Día de descanso. Recuperar también es entrenar.",
  "streakOn": "Llevas {n} de racha. Una sesión verificada la mantiene viva.",
  "default": "Las misiones se completan cuando Strava verifica tu sesión.",
  "moment": {
    "accepted": "Misión aceptada. Nos vemos ahí fuera.",
    "questDone": "Misión completada: {text}.",
    "sportLevel": "{label}, nivel {level}. Cada vez estás más fuerte.",
    "accountLevel": "Nivel de cuenta {level}. Estás construyendo algo.",
    "stravaNudge": "Conecta Strava. Las sesiones verificadas son las que dan XP y completan misiones."
  }
};

es.badge = {
  "first-workout": {
    "name": "Primeros pasos",
    "desc": "Completa tu primera sesión"
  },
  "streak-3": {
    "name": "Racha en marcha",
    "desc": "Consigue una racha de 3 días"
  },
  "streak-7": {
    "name": "Guerrero semanal",
    "desc": "Consigue una racha de 7 días"
  },
  "streak-14": {
    "name": "Bestia de quincena",
    "desc": "Consigue una racha de 14 días"
  },
  "level-5": {
    "name": "Estrella en ascenso",
    "desc": "Llega al nivel 5"
  },
  "level-10": {
    "name": "Doble dígito",
    "desc": "Llega al nivel 10"
  },
  "workouts-50": {
    "name": "Medio centenar",
    "desc": "Completa 50 sesiones"
  },
  "hours-12": {
    "name": "Horas de vuelo",
    "desc": "Entrena más de 12 horas en total"
  },
  "bike-100": {
    "name": "Centenario sobre ruedas",
    "desc": "Rueda 100 km en total"
  },
  "bike-500": {
    "name": "Fondista de la bici",
    "desc": "Rueda 500 km en total"
  },
  "run-100": {
    "name": "Correcaminos",
    "desc": "Corre 100 km en total"
  },
  "swim-25": {
    "name": "Pez",
    "desc": "Nada 25 km en total"
  },
  "brick": {
    "name": "Albañil",
    "desc": "Completa una sesión brick"
  },
  "triple": {
    "name": "Triple amenaza",
    "desc": "Corre, pedalea y nada el mismo día"
  },
  "all-rounder": {
    "name": "Todoterreno",
    "desc": "Completa una sesión de correr, bici, natación y gimnasio"
  },
  "long-run-30": {
    "name": "Listo para el maratón",
    "desc": "Completa una tirada de 30 km o más"
  },
  "bike-week-200": {
    "name": "Semanón de bici",
    "desc": "Rueda 200 km de bici en una sola semana"
  }
};

es.quest = {
  "plan-done": "Termina la sesión planificada de hoy",
  "min-45": "Entrena 45+ minutos hoy",
  "two-disc": "Dos deportes en un mismo día",
  "streak": "Mantén viva la racha",
  "km-10": "Haz 10 km hoy",
  "brick": "Clava la sesión brick",
  "pack-bag": "Prepara la bolsa de mañana",
  "rest-day": "Día de descanso: tómatelo, también cuenta"
};

es.scene = {
  "coach": "Entrenador"
};

es.ex = {
  "back-squat": {
    "name": "Sentadilla trasera",
    "cues": [
      "Activa el core antes de bajar",
      "Rodillas en línea con los pies, siéntate entre las caderas",
      "Empuja el suelo: profundidad completa"
    ]
  },
  "romanian-deadlift": {
    "name": "Peso muerto rumano",
    "cues": [
      "Bisagra de cadera, rodillas algo flexionadas",
      "Barra pegada, tibias verticales",
      "Nota el estiramiento del femoral, espalda recta"
    ]
  },
  "trap-bar-deadlift": {
    "name": "Peso muerto con barra hexagonal",
    "cues": [
      "Pecho arriba, empuja el suelo",
      "Columna neutra, dorsales activos",
      "Ponte bien recto y aprieta glúteos arriba"
    ]
  },
  "bulgarian-split-squat": {
    "name": "Sentadilla búlgara",
    "cues": [
      "El peso, sobre el talón de delante",
      "Baja en vertical, tronco erguido",
      "Controla la rodilla de atrás hacia el suelo"
    ]
  },
  "step-up": {
    "name": "Subida al cajón",
    "cues": [
      "Empuja con el pie de arriba",
      "No te impulses con la pierna de atrás",
      "Controla la bajada, sin rebotes"
    ]
  },
  "standing-calf-raise": {
    "name": "Elevación de gemelos de pie",
    "cues": [
      "Recorrido completo, talones de abajo arriba",
      "Pausa arriba y aprieta",
      "Baja despacio"
    ]
  },
  "nordic-hamstring-curl": {
    "name": "Curl nórdico",
    "cues": [
      "Tobillos bien sujetos",
      "Baja lo más despacio que puedas",
      "Cadera extendida, la bisagra es la rodilla"
    ]
  },
  "copenhagen-plank": {
    "name": "Plancha Copenhague",
    "cues": [
      "Hombro justo encima del codo",
      "Aprieta el aductor de arriba",
      "Línea recta de la cabeza a la cadera"
    ]
  },
  "pull-up": {
    "name": "Dominadas",
    "cues": [
      "Empieza colgado con los brazos estirados",
      "Lleva los codos abajo y atrás",
      "Barbilla por encima de la barra, baja controlado"
    ]
  },
  "dumbbell-bench-press": {
    "name": "Press de banca con mancuernas",
    "cues": [
      "Escápulas pegadas al banco",
      "Baja a la mitad del pecho",
      "Empuja hacia arriba y un poco hacia dentro"
    ]
  },
  "seated-cable-row": {
    "name": "Remo sentado en polea",
    "cues": [
      "Pecho alto, tira hacia el ombligo",
      "Junta las escápulas",
      "No te eches atrás: quédate sobre la cadera"
    ]
  },
  "shoulder-press": {
    "name": "Press de hombro",
    "cues": [
      "Core firme, sin arquear la zona lumbar",
      "Empuja hasta estirar los brazos del todo",
      "Barra o mancuernas sobre el medio del pie"
    ]
  },
  "face-pull": {
    "name": "Face pull",
    "cues": [
      "Tira a la altura de los ojos, codos altos",
      "Rota hacia fuera al final",
      "Poco peso y tempo lento"
    ]
  },
  "pallof-press": {
    "name": "Press Pallof",
    "cues": [
      "Cadera y hombros mirando al frente",
      "Empuja recto y resiste el giro",
      "Despacio al salir, despacio al volver"
    ]
  },
  "barbell-bench-press": {
    "name": "Press de banca (barra)",
    "cues": [
      "Pies firmes, escápulas apretadas",
      "Baja a la parte baja del pecho, codos a ~45°",
      "Empuja arriba y un poco hacia atrás, sobre los hombros"
    ]
  },
  "incline-dumbbell-press": {
    "name": "Press inclinado (mancuernas)",
    "cues": [
      "Banco a 30–45°",
      "Baja a la parte alta del pecho",
      "Sube sin chocar las mancuernas"
    ]
  },
  "cable-fly-crossover": {
    "name": "Cruce de poleas",
    "cues": [
      "Codos algo flexionados y fijos",
      "Como abrazando un barril: las manos se juntan delante",
      "Vuelve despacio hasta estirar"
    ]
  },
  "dumbbell-chest-fly": {
    "name": "Aperturas (mancuernas)",
    "cues": [
      "Codos ligeramente flexionados",
      "Abre hasta estirar, sin pasar de los hombros",
      "Aprieta el pecho para cerrar"
    ]
  },
  "machine-chest-fly": {
    "name": "Aperturas (máquina)",
    "cues": [
      "Ajusta el asiento: agarres a la altura del pecho",
      "Codos sueltos, aprieta al cerrar",
      "Controla la vuelta"
    ]
  },
  "band-chest-fly": {
    "name": "Aperturas (goma)",
    "cues": [
      "Aléjate hasta que la goma esté tensa al empezar",
      "Brazos abiertos, codos algo flexionados",
      "Aprieta, pausa y vuelve despacio"
    ]
  },
  "suspension-chest-fly": {
    "name": "Aperturas (TRX)",
    "cues": [
      "Cuerpo en línea recta, como en plancha",
      "Abre los brazos despacio, codos sueltos",
      "Aprieta para subir: cuanto más inclinado, más duro"
    ]
  },
  "chest-dip": {
    "name": "Fondos en paralelas",
    "cues": [
      "Inclínate un poco hacia delante para cargar el pecho",
      "Baja hasta que los hombros queden algo por debajo de los codos",
      "Sube hasta estirar los brazos"
    ]
  },
  "assisted-chest-dip": {
    "name": "Fondos asistidos",
    "cues": [
      "Más contrapeso lo hace más fácil",
      "Inclínate hacia delante y baja controlado",
      "Sube sin rebotar en el apoyo"
    ]
  },
  "weighted-chest-dip": {
    "name": "Fondos lastrados",
    "cues": [
      "Cinturón ajustado, el peso quieto",
      "La misma profundidad que sin lastre",
      "Empuja hacia arriba sin balancearte"
    ]
  },
  "bent-over-row": {
    "name": "Remo con barra",
    "cues": [
      "Inclínate a ~45°, espalda recta",
      "Lleva la barra a las costillas bajas",
      "Baja controlado, sin balancear el tronco"
    ]
  },
  "lat-pulldown": {
    "name": "Jalón al pecho (polea)",
    "cues": [
      "Muslos bien sujetos bajo el apoyo",
      "Lleva la barra a la parte alta del pecho",
      "Codos abajo y hacia dentro, sube despacio"
    ]
  },
  "deadlift": {
    "name": "Peso muerto (barra)",
    "cues": [
      "Barra sobre el medio del pie, tibias cerca",
      "Core firme, empuja el suelo",
      "Bloquea con los glúteos, no con la zona lumbar"
    ]
  },
  "lateral-raise": {
    "name": "Elevaciones laterales (mancuernas)",
    "cues": [
      "Lleva los codos por delante",
      "Sube hasta la altura del hombro, no más",
      "Baja despacio, sin balanceo"
    ]
  },
  "arnold-press": {
    "name": "Press Arnold (mancuernas)",
    "cues": [
      "Empieza con las palmas hacia ti, a la altura de la barbilla",
      "Gira hacia fuera mientras empujas",
      "Deshaz el giro al bajar"
    ]
  },
  "dumbbell-curl": {
    "name": "Curl de bíceps (mancuernas)",
    "cues": [
      "Codos pegados al cuerpo",
      "Sube y gira el meñique hacia dentro arriba",
      "Baja del todo, despacio"
    ]
  },
  "hammer-curl": {
    "name": "Curl martillo (mancuernas)",
    "cues": [
      "Pulgares arriba, palmas enfrentadas",
      "Codos quietos, sube hasta el hombro",
      "Controla la bajada"
    ]
  },
  "bicep-curl-21s": {
    "name": "Curl 21",
    "cues": [
      "7 reps la mitad de abajo, 7 la de arriba, 7 completas",
      "Los codos se quedan pegados al cuerpo",
      "Menos peso que en tu curl normal"
    ]
  },
  "triceps-pushdown": {
    "name": "Extensión de tríceps en polea",
    "cues": [
      "Codos pegados al cuerpo",
      "Empuja hasta estirar del todo",
      "Solo se mueven los antebrazos"
    ]
  },
  "triceps-rope-pushdown": {
    "name": "Extensión de tríceps con cuerda",
    "cues": [
      "Codos pegados a las costillas",
      "Separa la cuerda abajo",
      "Controla la cuerda al subir"
    ]
  },
  "leg-press": {
    "name": "Prensa de piernas",
    "cues": [
      "Pies al ancho de hombros, en el centro de la plataforma",
      "Baja hasta que las rodillas lleguen a ~90°",
      "No bloquees las rodillas de golpe arriba"
    ]
  },
  "leg-extension": {
    "name": "Extensión de cuádriceps (máquina)",
    "cues": [
      "Rodilla alineada con el eje de la máquina",
      "Estira del todo y aprieta el cuádriceps",
      "Baja despacio"
    ]
  },
  "lying-leg-curl": {
    "name": "Curl femoral tumbado (máquina)",
    "cues": [
      "Cadera pegada al apoyo",
      "Lleva los talones hacia los glúteos",
      "Baja controlado"
    ]
  },
  "seated-leg-curl": {
    "name": "Curl femoral sentado (máquina)",
    "cues": [
      "Apoyo del muslo ajustado sobre las rodillas",
      "Lleva los talones abajo y atrás",
      "Vuelve despacio hasta estirar"
    ]
  },
  "box-squat": {
    "name": "Sentadilla al cajón (barra)",
    "cues": [
      "Siéntate atrás hacia el cajón, tibias verticales",
      "Pausa breve, sin perder la tensión",
      "Sube sin balancearte"
    ]
  },
  "barbell-bulgarian-split-squat": {
    "name": "Sentadilla búlgara (barra)",
    "cues": [
      "Barra en la espalda alta, pie de atrás en el banco",
      "Baja en vertical, tronco erguido",
      "Empuja con el talón de delante"
    ]
  },
  "box-jump": {
    "name": "Salto al cajón",
    "cues": [
      "Balancea los brazos y salta hacia arriba, no hacia delante",
      "Aterriza suave y en silencio, rodillas hacia fuera",
      "Baja andando, no saltando"
    ]
  },
  "calf-press": {
    "name": "Gemelos en prensa (máquina)",
    "cues": [
      "Metatarsos en el borde de la plataforma",
      "Estira del todo abajo",
      "Empuja bien arriba y pausa"
    ]
  },
  "calf-extension-machine": {
    "name": "Extensión de gemelos (máquina)",
    "cues": [
      "Rodillas estiradas pero sin bloquear",
      "Estira la punta en todo el recorrido",
      "Vuelve despacio"
    ]
  },
  "bird-dog": {
    "name": "Bird dog",
    "cues": [
      "Manos bajo los hombros, rodillas bajo la cadera",
      "Estira el brazo y la pierna contrarios",
      "La cadera nivelada, sin girar"
    ]
  },
  "ab-wheel": {
    "name": "Rueda abdominal",
    "cues": [
      "Pelvis metida, costillas abajo",
      "Rueda solo hasta donde mantengas la espalda recta",
      "Vuelve con el abdomen, no con la cadera"
    ]
  },
  "ab-scissors": {
    "name": "Tijeras abdominales",
    "cues": [
      "Zona lumbar pegada al suelo",
      "Piernas estiradas, cruza y cambia",
      "Patadas cortas y controladas"
    ]
  },
  "bicycle-crunch": {
    "name": "Bicicleta abdominal",
    "cues": [
      "Codo hacia la rodilla contraria",
      "Estira bien la otra pierna",
      "Gira desde las costillas, no desde el cuello"
    ]
  },
  "bicycle-crunch-raised-legs": {
    "name": "Bicicleta abdominal con piernas elevadas",
    "cues": [
      "Las piernas no tocan el suelo en ningún momento",
      "Codo hacia la rodilla contraria",
      "Mejor lento y controlado que rápido"
    ]
  },
  "burpee": {
    "name": "Burpee",
    "cues": [
      "Manos al suelo, salta los pies atrás",
      "Pecho al suelo y empuja",
      "Pies dentro y salta con los brazos arriba"
    ]
  },
  "air-bike": {
    "name": "Air bike",
    "cues": [
      "Empuja y tira de los manillares",
      "Pedalea en todo el recorrido",
      "Más esfuerzo = más resistencia del aire"
    ]
  },
  "aerobics": {
    "name": "Step",
    "cues": [
      "Sube el pie entero a la plataforma",
      "Mantén un ritmo constante",
      "Respira: ritmo de poder hablar"
    ]
  },
  "boxing": {
    "name": "Boxeo",
    "cues": [
      "Guardia arriba, barbilla abajo",
      "Golpea desde la cadera, no solo con el brazo",
      "Ligero de pies"
    ]
  }
};

es.muscle = {
  "Chest": "Pecho",
  "Back": "Espalda",
  "Shoulders": "Hombros",
  "Biceps": "Bíceps",
  "Triceps": "Tríceps",
  "Forearms": "Antebrazos",
  "Traps": "Trapecios",
  "Quads": "Cuádriceps",
  "Hamstrings": "Femorales",
  "Glutes": "Glúteos",
  "Calves": "Gemelos",
  "Adductors": "Aductores",
  "Abs": "Abdomen",
  "Full body": "Cuerpo entero",
  "Cardio": "Cardio"
};

es.equip = {
  "Barbell": "Barra",
  "Dumbbell": "Mancuernas",
  "Kettlebell": "Kettlebell",
  "Machine": "Máquina",
  "Cable": "Polea",
  "Band": "Goma",
  "Trap bar": "Barra hexagonal",
  "Bodyweight": "Peso corporal",
  "Other": "Otro"
};

es.gym = {
  "kind": {
    "warmup": "Calentamiento",
    "work": "Efectiva",
    "drop": "Drop set",
    "failure": "Al fallo"
  },
  "letter": {
    "warmup": "C",
    "drop": "D",
    "failure": "F"
  },
  "rest": "Descanso {time}",
  "restOff": "Sin descanso",
  "logged": "Apuntada",
  "restLeft": "Quedan {time} de descanso",
  "restK": "Descanso",
  "less15": "15 segundos menos",
  "more15": "15 segundos más",
  "skip": "Saltar",
  "time": "Tiempo",
  "pressStart": "pulsa Empezar cuando estés listo",
  "start": "Empezar",
  "save": "Guardar",
  "finish": "Terminar",
  "exercises": "Ejercicios",
  "noExercises": "Aún no hay ejercicios. Añade alguno o empieza desde una rutina en Ajustes.",
  "addExercises": "Añadir ejercicios",
  "saveRoutine": "Guardar como rutina",
  "menu": {
    "up": "Subir",
    "down": "Bajar",
    "link": "Superserie con el siguiente",
    "unlink": "Quitar de la superserie",
    "replace": "Cambiar ejercicio",
    "remove": "Quitar ejercicio"
  },
  "more": "Más",
  "moreAria": "{name}: más opciones",
  "colSet": "Serie",
  "colLast": "Antes",
  "colTime": "Tiempo",
  "colKg": "Kg",
  "colPlusKg": "+Kg",
  "colReps": "Reps",
  "done": "Hecha",
  "supersetAria": "Superserie {letter}: {name}",
  "superset": "Superserie {letter}",
  "historyAria": "{name}: historial y récords",
  "dragAria": "Arrastra para reordenar {name}",
  "dragTitle": "Arrastra para reordenar",
  "restBetween": "Descanso entre series",
  "note": "Nota",
  "notePh": "Una nota para este ejercicio",
  "noteAria": "Nota para {name}",
  "howTo": "Cómo se hace",
  "addSet": "Añadir serie",
  "setName": "Serie {label} ({kind})",
  "useLast": "Usar la anterior: {set}",
  "lastPrefix": "Anterior ",
  "changeType": "{name}. Cambiar el tipo o quitarla",
  "removeSet": "Quitar serie",
  "clockAria": {
    "start": "Poner en marcha el reloj de {name}",
    "stop": "Parar el reloj de {name}"
  },
  "seconds": "segundos",
  "addedKilos": "kilos añadidos",
  "kilos": "kilos",
  "reps": "repeticiones",
  "setDone": "{name} hecha",
  "setDonePR": "{name} hecha, récord personal",
  "pr": "PR",
  "sumSets": "Series",
  "sumVolume": "Volumen",
  "sumTime": "Tiempo",
  "savedEarned": "Guardado. Esta sesión te ha dado",
  "backToLog": "Volver al registro",
  "routineTitle": "Guardar como rutina",
  "routineLabel": "Nombre de la rutina",
  "routineSubmit": "Guardar rutina",
  "routineSaved": "«{name}» guardada. Empiézala desde Ajustes o con el botón +.",
  "tickFirst": "Marca antes al menos una serie efectiva.",
  "saved": "Guardado",
  "flyChip": "+1 serie",
  "replaceTitle": "Cambiar ejercicio",
  "removeConfirm": {
    "one": "¿Quitar {name}? También se borra su serie apuntada.",
    "other": "¿Quitar {name}? También se borran sus {n} series apuntadas."
  }
};

es.pose = {
  "run": [
    "Postura alta, hombros sueltos",
    "Cadencia rápida y ligera (~180 ppm)",
    "Apoya bajo la cadera"
  ],
  "bike": [
    "Pedalada redonda y fluida",
    "Agarre y hombros relajados",
    "Mantén el RPE / la FC objetivo"
  ],
  "swim": [
    "Brazada larga, codo alto en el agarre",
    "Rota desde la cadera",
    "Suelta el aire de forma continua bajo el agua"
  ],
  "mobility": [
    "Muévete lento y controlado",
    "Respira en cada postura",
    "Nunca fuerces un estiramiento"
  ],
  "fallback": [
    "Controla la fase excéntrica",
    "Recorrido completo",
    "Apunta peso + RPE"
  ]
};

es.stats = {
  "heaviest": "Más peso: {v} kg",
  "e1rm": "1RM est.: {v} kg",
  "mostReps": "Más reps: {v}",
  "longest": "Más tiempo: {v} s",
  "subE1rm": "1RM est.",
  "subHeaviest": "más peso",
  "subLongest": "más tiempo",
  "subReps": "más reps",
  "repsN": "{n} reps",
  "noSets": "No has apuntado series de gimnasio en las últimas cuatro semanas.",
  "balance": "{total} series efectivas en cuatro semanas. {muscle} se llevó más ({pct}%).",
  "noneFor": "Nada para {list}.",
  "groupsNoSets": "{n} grupos musculares sin ninguna serie.",
  "or": "ni"
};

es.split = {
  "preset": {
    "full3": "Cuerpo entero ×3",
    "upper-lower": "Torso / Pierna",
    "ppl": "Empuje / Tirón / Pierna",
    "arnold": "Rutina Arnold",
    "bro5": "Bro split ×5",
    "ppl6": "Empuje / Tirón / Pierna ×6"
  },
  "day": {
    "fullA": "Cuerpo entero A",
    "fullB": "Cuerpo entero B",
    "fullC": "Cuerpo entero C",
    "upper": "Torso",
    "lower": "Pierna",
    "push": "Empuje",
    "pull": "Tirón",
    "legs": "Pierna",
    "chestBack": "Pecho y espalda",
    "shouldersArms": "Hombros y brazos",
    "chest": "Pecho",
    "back": "Espalda",
    "shoulders": "Hombros",
    "arms": "Brazos"
  },
  "rest": "Descanso",
  "dayN": "Día {n}",
  "addDay": "Añade al menos un día de entreno.",
  "tooMany": "{gym} días de gimnasio, pero solo {days} días de entreno a la semana. El entrenador meterá lo que pueda.",
  "noGroups": "{label} aún no tiene grupos musculares.",
  "missing": "Ningún día trabaja {list}.",
  "backToBack": "{a} y {b} trabajan {list} en días seguidos."
};

es.gh = {
  "est1rm": "1RM estimado",
  "longestSet": "Serie más larga",
  "mostReps": "Más repeticiones",
  "chartAria": "De {a} el {da} a {b} el {db}",
  "exercise": "Ejercicio",
  "tE1rm": "1RM est.",
  "tHeaviest": "Más peso",
  "tMostReps": "Más reps",
  "tLongest": "Más tiempo",
  "tBest": "Mejor sesión",
  "volumeOn": "volumen · {date}",
  "historyAria": "Historial de {name}",
  "history": "Historial",
  "e1rmNote": "El 1RM estimado sale de tu mejor serie (fórmula de Epley, series de {n} repeticiones o menos); no es un levantamiento que hayas hecho.",
  "sessions": "Sesiones",
  "noTicked": "Aún no has marcado series de este ejercicio. Sus récords y su gráfica empiezan con tu primera sesión apuntada.",
  "records": "Récords",
  "recordsEmpty": "Tus mejores levantamientos aparecen aquí cuando apuntes una sesión de gimnasio.",
  "plaqueAria": "{name}: {value} {sub}. Abrir historial",
  "weeklyAria": "Series efectivas por semana: {vals}",
  "weeklyAriaM": "Series efectivas por semana de {muscle}: {vals}",
  "gym": "Gimnasio",
  "gymEmpty": "Apunta una sesión de gimnasio y aquí verás tu volumen semanal y el equilibrio muscular.",
  "gymVolume": "Volumen de gimnasio",
  "setsThisWeek": " series esta semana",
  "muscle": "Músculo",
  "allMuscles": "Todos los músculos",
  "perWeek": "Series efectivas por semana · {from} – esta semana",
  "balance": "Equilibrio muscular",
  "last4": "últimas 4 semanas"
};

es.pk = {
  "kind": {
    "weight_reps": "Peso y repeticiones",
    "bodyweight": "Repeticiones con peso corporal",
    "time": "Tiempo"
  },
  "addExercises": "Añadir ejercicios",
  "yours": " · tuyo",
  "nothing": "No hay coincidencias. Prueba con menos letras, quita un filtro o créalo.",
  "recent": "Recientes",
  "create": "Crear",
  "add": "Añadir",
  "addN": "Añadir {n}",
  "name": "Nombre",
  "equipment": "Material",
  "mainMuscle": "Músculo principal",
  "loggedAs": "Se apunta como",
  "back": "Atrás",
  "saveExercise": "Guardar ejercicio",
  "createExercise": "Crear ejercicio",
  "search": "Buscar ejercicio",
  "allEquipment": "Todo el material",
  "allMuscles": "Todos los músculos",
  "muscle": "Músculo",
  "save": "Guardar",
  "errName": "Ponle un nombre.",
  "errExists": "Ese ejercicio ya existe.",
  "routine": "Rutina"
};

es.ed = {
  "segKind": {
    "warmup": "Calentamiento",
    "work": "Trabajo",
    "rest": "Descanso / suave",
    "cooldown": "Vuelta a la calma"
  },
  "label": "Nombre",
  "min": "min",
  "removeSegment": "Quitar bloque",
  "exercise": "Ejercicio",
  "superset": "Superserie {letter}",
  "setsAria": "Series de {name}",
  "repsAria": "Repeticiones de {name}",
  "secondsAria": "Segundos de {name}",
  "sets": " series",
  "reps": "reps",
  "s": "s",
  "moveUp": "Subir {name}",
  "moveDown": "Bajar {name}",
  "drag": "Arrastra para reordenar {name}",
  "remove": "Quitar {name}",
  "item": "Cosa",
  "removeItem": "Quitar",
  "newSession": "Nueva sesión",
  "editSession": "Editar sesión",
  "startRoutine": "Empezar una rutina",
  "title": "Título",
  "titlePh": "p. ej. Tirada larga en bici Z2",
  "type": "Tipo",
  "intensity": "Intensidad",
  "date": "Fecha",
  "distance": "Distancia (km, opcional)",
  "duration": "Duración: {d}",
  "notes": "Notas / plan",
  "notesPh": "Objetivos, ritmos, recordatorios…",
  "intervals": "Estructura de series",
  "noSegments": "Sin bloques. Añade bloques de trabajo y descanso para dibujar la gráfica.",
  "addSegment": "Añadir bloque",
  "gymExercises": "Ejercicios de gimnasio",
  "noExercises": "Sin ejercicios.",
  "addExercises": "Añadir ejercicios",
  "packing": "Lista para la bolsa",
  "noItems": "Nada todavía.",
  "addItem": "Añadir",
  "delete": "Borrar",
  "duplicate": "Duplicar",
  "cancel": "Cancelar",
  "save": "Guardar",
  "newSeg": "Trabajo",
  "deleteConfirm": "¿Borrar esta sesión? No se puede deshacer.",
  "deleted": "Sesión borrada",
  "duplicated": "Sesión duplicada",
  "session": "Sesión",
  "questAccepted": "Misión aceptada",
  "saved": "Sesión guardada",
  "copy": "{title} (copia)"
};

es.ob = {
  "eco": {
    "endurance": {
      "name": "Resistencia / Triatlón",
      "sub": "Progresión en natación, bici y correr"
    },
    "hyrox": {
      "name": "HYROX",
      "sub": "Fuerza funcional híbrida + ritmo aeróbico"
    },
    "hybrid": {
      "name": "Atleta híbrido",
      "sub": "Fuerza en el gimnasio + deportes de cardio"
    },
    "gym": {
      "name": "Solo gimnasio / fuerza",
      "sub": "Pesas, rutinas divididas y acondicionamiento"
    }
  },
  "athlete": {
    "tri": {
      "name": "Triatleta",
      "sub": "Natación · bici · correr"
    },
    "run": {
      "name": "Corredor",
      "sub": "Del 5k al ultra"
    },
    "bike": {
      "name": "Ciclista",
      "sub": "Carretera, gravel y fondo"
    },
    "swim": {
      "name": "Nadador",
      "sub": "Piscina y aguas abiertas"
    }
  },
  "goal": {
    "sprint": {
      "name": "Triatlón sprint",
      "sub": "750 m nado · 20 km bici · 5 km carrera"
    },
    "olympic": {
      "name": "Triatlón olímpico",
      "sub": "1,5 km nado · 40 km bici · 10 km carrera"
    },
    "half": {
      "name": "70.3 · Medio Ironman",
      "sub": "1,9 km nado · 90 km bici · 21,1 km carrera"
    },
    "full": {
      "name": "140.6 · Ironman",
      "sub": "3,8 km nado · 180 km bici · 42,2 km carrera"
    },
    "5k": {
      "name": "5k · 10k",
      "sub": "Velocidad y umbral"
    },
    "half-mar": {
      "name": "Media maratón",
      "sub": "Construir fondo para 21,1 km"
    },
    "marathon": {
      "name": "Maratón",
      "sub": "Los 42,2 km completos"
    },
    "ultra": {
      "name": "Ultra / Trail",
      "sub": "50 km+, horas de pie"
    },
    "fondo": {
      "name": "Gran Fondo",
      "sub": "Marcha de 100–160 km"
    },
    "century": {
      "name": "Century (160 km)",
      "sub": "160 km / 100 millas"
    },
    "stage": {
      "name": "Carrera por etapas",
      "sub": "Varios días de carga seguida"
    },
    "ftp": {
      "name": "Subir el FTP",
      "sub": "Sin carrera: más potencia pura"
    },
    "ow15": {
      "name": "Aguas abiertas 1,5 km",
      "sub": "Tu primera distancia en aguas abiertas"
    },
    "ow3k": {
      "name": "Aguas abiertas 3 km+",
      "sub": "Fondo de travesía"
    },
    "meet": {
      "name": "Competición en piscina",
      "sub": "Ritmo de 100–400 m"
    },
    "fitness": {
      "name": "Forma general",
      "sub": "Técnica y base aeróbica"
    }
  },
  "gymgoal": {
    "strength": {
      "name": "Fuerza máxima",
      "sub": "Básicos pesados, pocas repeticiones"
    },
    "hypertrophy": {
      "name": "Hipertrofia / ganar músculo",
      "sub": "Rutinas guiadas por volumen"
    },
    "conditioning": {
      "name": "Acondicionamiento funcional",
      "sub": "Motor, circuitos y acarreos"
    },
    "support": {
      "name": "Resistencia y prevención de lesiones",
      "sub": "Fuerza al servicio del cardio"
    }
  },
  "hyb": {
    "Gym / Strength": "Gimnasio / fuerza",
    "Running": "Correr",
    "Cycling": "Ciclismo",
    "Swimming": "Natación"
  },
  "gen": [
    "El entrenador IA está montando tu macrociclo multideporte…",
    "Ajustando las curvas de periodización…",
    "Calculando el reparto de intensidades…",
    "Ajustando objetivos de fuerza y vatios a tus marcas…",
    "Revisando las fases de recuperación…"
  ],
  "qEco": "Elige tu tipo de entrenamiento principal:",
  "qAthlete": "¿Qué tipo de atleta de resistencia eres?",
  "qGoal": "¿Cuál es tu distancia objetivo?",
  "qHybrid": "Monta tu mezcla híbrida.",
  "hybridSub": "Elige todos los deportes que quieras en tu semana",
  "qGymGoal": "¿Cuál es tu objetivo principal en el gimnasio?",
  "qHyrox": "Tus ritmos y marcas funcionales de HYROX.",
  "runPace1k": "Ritmo actual corriendo (series de 1 km)",
  "runPacePh": "4:45 min/km",
  "sled": "Soltura con el trineo (empuje / arrastre)",
  "sledPh": "p. ej. 125 kg de empuje, constante",
  "wallball": "Umbral de wall balls (reps seguidas)",
  "wallballPh": "p. ej. 40 reps con 6 kg",
  "qRace": "¿Cuándo es tu carrera A?",
  "raceDate": "Fecha de la carrera",
  "raceName": "Nombre de la carrera",
  "raceNamePhHyrox": "HYROX Madrid",
  "raceNamePh": "Ironman 70.3 Marbella",
  "finish": "Terminar cómodo",
  "pr": "Ir a por marca / tiempo",
  "qBaselines": "Tus marcas de referencia.",
  "ftp": "FTP en bici (W)",
  "runThreshold": "Ritmo de umbral corriendo",
  "runThresholdPh": "4:30 min/km",
  "swimPace": "Ritmo a los 100 m nadando",
  "swimPacePh": "1:45 / 100 m",
  "rhr": "FC en reposo",
  "maxhr": "FC máxima",
  "optional": "opcional",
  "qWeek": "¿Cómo es tu semana de entreno?",
  "longDays": "Días preferidos para las tiradas largas",
  "restDays": "Días de descanso total",
  "capacity": "Horas de entreno a la semana",
  "perWeek": " h / semana",
  "qAnalysis": "Analizando tu perfil de atleta con Strava",
  "hSessions": "Sesiones · últimas 4 semanas",
  "hVolume": "Volumen semanal medio",
  "hBike": "Bici por semana",
  "hRun": "Correr por semana",
  "hSwim": "Natación por semana",
  "hVerified": "Verificadas por Strava",
  "gap": "Tu objetivo de <b>{target} h/semana</b> está muy por encima de tus ~{recent} h/semana recientes. El plan aplicará una progresión para prevenir lesiones: el volumen sube como mucho un 10–15% por semana desde tu base real.",
  "match": "Tu objetivo de <b>{target} h/semana</b> encaja con lo que entrenas ahora. El plan parte directamente de tu base.",
  "noHistory": "No hay historial reciente. El plan empieza con una base prudente y sube poco a poco.",
  "restDay": "Descanso",
  "moveHere": ": toca para mover {group} aquí",
  "dayName": "Nombre del día {n}",
  "removeDay": "Quitar {label}",
  "addGroup": "Añadir un grupo muscular a {label}",
  "add": "Añadir",
  "qSplit": "Monta tu rutina de gimnasio.",
  "splitSub": "Empieza con una plantilla y dale forma. Toca un músculo y luego otro día para moverlo, o arrástralo.",
  "selectedAria": "{group} seleccionado",
  "selected": "<b>{group}</b> seleccionado",
  "moveBefore": "Mover {group} al día anterior",
  "moveAfter": "Mover {group} al día siguiente",
  "remove": "Quitar",
  "trainingDay": "Día de entreno",
  "restDayBtn": "Día de descanso",
  "aria": "Configurar el entrenador IA",
  "back": "Atrás",
  "stepAnalysis": "Entrenador IA · análisis de Strava",
  "step": "Entrenador IA · paso {n} de {total}",
  "generate": "Crear mi plan",
  "continue": "Seguir",
  "genAria": "Creando el plan",
  "genSub": "Tarda unos segundos. Estamos ajustando tu plan.",
  "added": {
    "one": "El entrenador IA ha añadido {n} sesión a tu calendario",
    "other": "El entrenador IA ha añadido {n} sesiones a tu calendario"
  },
  "failed": "No se pudo crear el plan. Vuelve a intentarlo.",
  "pickEco": "Elige antes tu tipo de entrenamiento",
  "pickAthlete": "Elige antes tu deporte",
  "pickGoal": "Elige antes tu distancia objetivo",
  "pickHybrid": "Elige al menos un deporte",
  "pickGymGoal": "Elige antes tu objetivo en el gimnasio",
  "signIn": "Inicia sesión para crear un plan."
};

es.chat = {
  "chat": "Chat",
  "signInText": "Inicia sesión para añadir amigos y escribirles. Tu entreno sigue siendo privado; solo se comparte lo que envías.",
  "signIn": "Iniciar sesión",
  "loading": "Cargando tus chats…",
  "unreadN": "{n} sin leer",
  "general": "General",
  "direct": "Privados",
  "more": "Más",
  "yourUsername": "Tu nombre de usuario: {name}. Editar",
  "notSet": "sin definir",
  "setUsername": "Elige tu nombre de usuario",
  "addFriend": "Añadir amigo",
  "request": "Solicitud",
  "wantsFriends": "{handle} quiere ser tu amigo",
  "accept": "Aceptar",
  "moreFor": "Más opciones para {name}",
  "declineRequest": "Rechazar solicitud",
  "you": "Tú: ",
  "sayHello": "Saluda",
  "threadAria": "{name}",
  "threadAriaUnread": {
    "one": "{name}, {n} sin leer",
    "other": "{name}, {n} sin leer"
  },
  "requested": "Enviada",
  "waitingFor": "Esperando a {who}",
  "them": "que acepte",
  "cancelRequest": "Cancelar solicitud",
  "noFriends": "Aún no tienes amigos. Toca Añadir amigo y escribe su nombre de usuario, o abre un atleta en el Ranking.",
  "noMessages": "Aún no hay mensajes. Saluda.",
  "read": " · Leído",
  "backToChats": "Volver a los chats",
  "viewProfileOf": "Ver el perfil de {name}",
  "friend": "Amigo",
  "moreOptions": "Más opciones",
  "viewProfile": "Ver perfil",
  "removeFriend": "Quitar amigo",
  "messagePh": "Escribe a {name}",
  "message": "Mensaje",
  "send": "Enviar",
  "theirUsername": "Su nombre de usuario",
  "add": "Añadir",
  "addHint": "Escribe su nombre de usuario exacto, o toca un atleta en el Ranking y añádelo desde su perfil.",
  "usernameRule": "El nombre de usuario lleva de 3 a 20 letras, números o _",
  "nowFriendsWith": "Ya sois amigos tú y {name}",
  "requestSent": "Solicitud enviada a @{name}",
  "friendAdded": "Amigo añadido",
  "wentWrong": "Algo ha fallado",
  "removeConfirm": "¿Quitar a {name} de tus amigos? No podréis escribiros.",
  "usernamePrompt": "Tu nombre de usuario (de 3 a 20 letras, números o _). Tus amigos lo usan para encontrarte.",
  "nowAt": "Ahora eres @{name}",
  "open": "Abrir",
  "chatUnread": "Chat, {n} sin leer",
  "notifications": "Notificaciones",
  "notificationsNew": "Notificaciones, {n} nuevas",
  "friendRequests": "Solicitudes de amistad",
  "decline": "Rechazar a {name}",
  "updates": "Novedades",
  "nothingNew": "Nada nuevo. Aquí verás las solicitudes de amistad y las novedades de la app.",
  "notif": {
    "accepted": "{name} ha aceptado tu solicitud de amistad",
    "request": "{name} quiere ser tu amigo"
  },
  "btn": {
    "friends": "Mensaje",
    "incoming": "Aceptar solicitud",
    "outgoing": "Enviada",
    "none": "Añadir amigo"
  },
  "nowFriends": "Ya sois amigos",
  "requestSentShort": "Solicitud enviada"
};

es.room = {
  "athlete": "Atleta",
  "unblock": "Desbloquear a {name}",
  "report": "Denunciar mensaje",
  "block": "Bloquear a {name}",
  "removeMine": "Borrar mi mensaje",
  "removeAdmin": "Borrar (admin)",
  "more": "Más",
  "moreAria": "Más opciones para este mensaje",
  "removed": "Mensaje borrado",
  "hidden": "Mensaje oculto (has bloqueado a {name})",
  "sending": "Enviando…",
  "notSent": "No enviado.",
  "retry": "Reintentar",
  "discard": "Descartar",
  "openProfile": "{name}, abrir perfil",
  "loadingEarlier": "Cargando mensajes anteriores…",
  "start": "Aquí empieza General. Buen rollo, y que sea de entreno.",
  "empty": "Aún no hay mensajes. Saluda a todo el mundo.",
  "loading": "Cargando General…",
  "general": "General",
  "loadFailed": "No se pudo cargar General. {error}",
  "tryAgain": "Reintentar",
  "aria": "Chat General",
  "offline": "Estás sin conexión. Puedes leer; los envíos esperan a que vuelvas.",
  "ph": "Escribe a todos",
  "phAria": "Escribe a todos en General",
  "send": "Enviar",
  "whatsWrong": "¿Qué pasa? (opcional)",
  "reportNote": "El responsable de Sprint Ville revisa cada denuncia. Al autor no se le dice quién le ha denunciado.",
  "reportBtn": "Denunciar",
  "reported": "Denunciado. Gracias por mantener General con buen ambiente.",
  "reportFailed": "No se pudo denunciar",
  "blockConfirm": "¿Bloquear a {name}? Dejarás de ver sus mensajes. No se le avisa.",
  "blocked": "{name} está bloqueado",
  "removeConfirm": "¿Borrar este mensaje para todos?",
  "wentWrong": "Algo ha fallado",
  "roomFailed": "No se pudo cargar la sala",
  "offlineSend": "Estás sin conexión. Tendrás que volver a enviar el mensaje cuando vuelvas.",
  "slowDown": "Más despacio: como mucho 10 mensajes por minuto.",
  "slowDownShort": "Más despacio: 10 por minuto como mucho.",
  "writeFirst": "Escribe algo primero.",
  "tooLong": "Que no pase de {n} caracteres."
};

es.auth = {
  "writeError": "No se pudo guardar ese cambio en tu cuenta. Puede que vuelva a aparecer al recargar. {detail}",
  "checkConnection": "Revisa tu conexión y vuelve a intentarlo.",
  "signedInSynced": {
    "one": "Sesión iniciada · {n} sesión local sincronizada con tu cuenta",
    "other": "Sesión iniciada · {n} sesiones locales sincronizadas con tu cuenta"
  },
  "signedInSyncing": "Sesión iniciada · tus datos ya se están sincronizando",
  "setPassword": "Nueva contraseña",
  "newPassword": "Nueva contraseña",
  "confirmPassword": "Repite la nueva contraseña",
  "updatePassword": "Cambiar contraseña",
  "noMatch": "Las contraseñas no coinciden.",
  "updated": "Contraseña cambiada. Ya has iniciado sesión.",
  "updateFailed": "No se pudo cambiar la contraseña",
  "signIn": "Iniciar sesión",
  "close": "Cerrar",
  "title": "Inicia sesión para sincronizar",
  "sub": "Tu entreno, en todos tus dispositivos.",
  "email": "Correo electrónico",
  "password": "Contraseña",
  "create": "Crear cuenta",
  "forgot": "¿Has olvidado la contraseña?",
  "magic": "Envíame un enlace mágico",
  "emailFirst": "Escribe primero tu correo arriba.",
  "magicSent": "Mira tu correo: te hemos enviado el enlace mágico.",
  "magicFailed": "No se pudo enviar el enlace",
  "resetSent": "Mira tu correo: te hemos enviado un enlace para cambiar la contraseña.",
  "resetFailed": "No se pudo enviar el correo",
  "created": "Cuenta creada. Confirma tu correo y luego inicia sesión.",
  "failed": "No se pudo iniciar sesión",
  "err": {
    "invalid": "Correo o contraseña incorrectos.",
    "unconfirmed": "Confirma primero tu correo y luego inicia sesión.",
    "exists": "Ya hay una cuenta con ese correo. Inicia sesión.",
    "short": "La contraseña necesita al menos 6 caracteres."
  }
};

es.lb = {
  "daysLeft": {
    "one": "Queda <b>{n}</b> día de la temporada {s}",
    "other": "Quedan <b>{n}</b> días de la temporada {s}"
  },
  "title": "Clasificación",
  "monthly": "Temporada mensual",
  "prize": "El primero se lleva un 20% de descuento en su próximo pedido de MOSKE.",
  "season": "Temporada",
  "allTime": "Histórico",
  "loading": "Cargando la clasificación…",
  "ranks": "Ranking",
  "noSync": "La clasificación necesita la sincronización en la nube.",
  "empty": "Aún no hay nadie en la clasificación. Completa un entreno verificado para aparecer.",
  "failed": "No se pudo cargar la clasificación. Revisa tu conexión y vuelve a intentarlo.",
  "up": "Subes {n} desde tu última visita",
  "down": "Bajas {n} desde tu última visita",
  "new": "Nuevo",
  "same": "Mismo puesto que en tu última visita",
  "top3": "Los tres primeros",
  "podAria": "#{rank} {name}, {xp} XP",
  "toPass": "Te faltan <b class=\"lb-gap\">{xp} XP</b> para pasar a {name}",
  "behind": "{name} está a <b class=\"lb-gap\">{xp} XP</b> de ti",
  "rival": "Tu rival",
  "chaser": "Quien te persigue",
  "you": "Tú, #{rank}"
};

es.pp = {
  "ms": {
    "first": "Primeros pasos",
    "tenK": "Primeros 10K",
    "centurion": "Centurión",
    "half": "Medio centenar",
    "king": "Rey de la constancia",
    "beast": "Bestia de quincena"
  },
  "profile": "Perfil",
  "athlete": "Atleta",
  "rank": "Puesto #{rank} en la temporada · ",
  "level": "Nivel {n}",
  "workouts": "Entrenos",
  "distance": "Distancia",
  "streak": "Racha",
  "hours": "Horas",
  "achievements": "Logros",
  "failed": "No se pudo cargar este perfil.",
  "loading": "Cargando perfil…"
};

es.misc = {
  "week": "Camino de la semana",
  "stopLabel": "{day}: {what}",
  "restLow": "descanso",
  "nothing": "nada planificado",
  "and": " y ",
  "verified": ", verificado",
  "today": ", hoy",
  "gateAria": "{title} en {n} días",
  "daysShort": "{n}d",
  "todayLow": "hoy",
  "dShort": "{n} d",
  "weekAria": "Camino de la semana: {flags} de {planned} días verificados{ev}. Abrir el camino de la temporada",
  "weekAriaEv": ", {title} en {n} días",
  "weekN": "Semana {n}",
  "now": "Ahora",
  "sessionsVerified": "{done} de {planned} sesiones verificadas",
  "sessionsWord": " sesiones · ",
  "hPlanned": " h previstas",
  "next8": "Próximas 8 semanas",
  "seasonPath": "Camino de la temporada",
  "addRace": "Añade una carrera en Ajustes y el camino llegará hasta su meta.",
  "shop": "Tienda",
  "loadingProducts": "Cargando productos…",
  "noProducts": "Todavía no hay productos en esta colección.",
  "shopFailed": "No se pudo cargar la tienda. Revisa tu conexión y vuelve a intentarlo.",
  "shareCard": "Compartir tarjeta",
  "drawing": "Dibujando tu tarjeta…",
  "drawFailed": "No se pudo dibujar la tarjeta. Inténtalo de nuevo en un momento.",
  "shareAlt": "Tu tarjeta para compartir: {title}",
  "sharePost": "Compartir post",
  "shareStory": "Compartir historia",
  "savePost": "Guardar post",
  "saveStory": "Guardar historia",
  "sizes": "El post mide 1080 × 1350 y la historia 1080 × 1920.",
  "session": "Sesión",
  "shareText": "{title} · hecho",
  "shareFailed": "Aquí no se ha podido compartir. Prueba a guardarla.",
  "trainedWith": "ENTRENADO CON SPRINT VILLE",
  "refreshing": "Actualizando…",
  "upToDate": "Todo al día",
  "refreshFailed": "No se pudo actualizar",
  "demoAthlete": "Atleta de prueba",
  "wentWrong": "Algo ha fallado",
  "thatsYou": "Ese eres tú.",
  "noAthlete": "No hay ningún atleta llamado @{name}.",
  "friendsOnly": "Solo puedes escribir a tus amigos.",
  "signInFirst": "Inicia sesión primero",
  "syncFailed": "No se pudo sincronizar ({status})",
  "stravaActivity": "Actividad de Strava"
};

es.pace = {
  "run": {
    "easy": "~5:05–5:30 /km",
    "steady": "~5:00 /km",
    "moderate": "RM ~4:40–4:55 /km",
    "threshold": "~4:10–4:25 /km (RPE 6–7)",
    "quality": "series duras, RPE 7–8",
    "vo2": "RPE 8–9",
    "race": "ritmo de carrera"
  },
  "bike": {
    "easy": "Z2 recuperación, RPE 3",
    "steady": "Z2 de charla, RPE 3–4",
    "threshold": "2–3×12–15′, RPE 6–7",
    "quality": "RPE 7",
    "vo2": "5×3′, RPE 8–9",
    "race": "esfuerzo de carrera"
  },
  "swim": {
    "easy": "aeróbico suave",
    "steady": "técnica aeróbica"
  },
  "brick": {
    "race": "ritmo de carrera del 70.3 al bajar de la bici"
  }
};

es.sheet = {
  "back": "Atrás",
  "close": "Cerrar"
};

es.rt = {
  "exercises": {
    "one": "{n} ejercicio",
    "other": "{n} ejercicios"
  },
  "start": "Empezar",
  "delete": "Borrar la rutina {name}",
  "newRecord": "Nuevo récord",
  "event": "Evento"
};

es.ai = {
  "failed": "No se pudo crear el plan con IA.",
  "unavailable": "El entrenador IA no está disponible ahora mismo.",
  "bad": "El entrenador IA ha devuelto un plan que la app no puede leer. Vuelve a intentarlo."
};

es.xp = {
  "reason": {
    "proof": "No cuenta: vincúlala en Strava para ganar XP.",
    "dup": "No cuenta: ya cuenta otra grabación de este mismo entreno.",
    "manual": "No cuenta: esta actividad de Strava se metió a mano, no se grabó.",
    "sets": "No cuenta: marca al menos 3 series efectivas.",
    "timestamps": "No cuenta: hay series marcadas sin hora.",
    "tooFast": "No cuenta: las series se marcaron demasiado rápido para ser una sesión.",
    "tooLong": "No cuenta: las series se reparten en más de 4 horas.",
    "short": "No cuenta: dura menos de 10 minutos.",
    "cap": "Tope diario de gimnasio: el gimnasio apuntado en la app da como mucho 150 XP al día."
  },
  "verified": "Verificada por Strava: +10% de XP",
  "verifiedShort": "Verificada",
  "checkin": "Check-in en tu gimnasio",
  "notCounted": "No cuenta",
  "savedNot": "Guardado. Esta sesión no ha dado XP:",
  "lbBase": "La clasificación cuenta la XP base: el material y los geles nunca cuentan aquí.",
  "baseN": "{n} base",
  "gearN": "{n} material",
  "gelN": "{n} nutrición",
  "coinsN": {
    "one": "+{n} moneda",
    "other": "+{n} monedas"
  },
  "carbsN": "+{n} g de carbohidratos"
};

es.checkin = {
  "title": "Check-in",
  "settingsLabel": "Check-in en el gimnasio",
  "stateOn": "Activado",
  "stateOff": "Desactivado",
  "what": "Al terminar una sesión de gimnasio, Sprint Ville puede comprobar si estás en el gimnasio que guardaste y, si es así, poner un pin en la sesión.",
  "p1": "Con la sesión solo se guarda un sí: nunca dónde estabas.",
  "p2": "La ubicación de tu gimnasio se guarda solo en este móvil. No se sincroniza ni se envía a ningún sitio.",
  "p3": "Está desactivado salvo que lo actives, y no cambia tu XP.",
  "onSaved": "Activado. Tu gimnasio está guardado en este móvil.",
  "onNoSpot": "Activado, pero aún no hay gimnasio guardado en este móvil.",
  "saveHere": "Guardar este sitio como mi gimnasio",
  "turnOff": "Desactivar y olvidar mi gimnasio",
  "turnOn": "Activar y guardar este sitio como mi gimnasio",
  "notNow": "Ahora no",
  "saved": "Gimnasio guardado. Al terminar una sesión aquí se añade el pin.",
  "noLocation": "No se pudo obtener tu ubicación. Revisa el permiso de ubicación del navegador."
};

es.gear = {
  "title": "MATERIAL",
  "item": {
    "bike-wheels": {
      "slot": "Ruedas",
      "blurb": "Unas ruedas mejores ruedan más rápido con los mismos vatios.",
      "t0": "Ruedas de serie",
      "t1": "Ruedas de aluminio",
      "t2": "Ruedas de carbono",
      "t3": "Carbono de perfil alto"
    },
    "bike-aerobars": {
      "slot": "Acoples",
      "blurb": "Agáchate y corta el viento.",
      "t0": "Sin acoples",
      "t1": "Acoples de pinza",
      "t2": "Acoples de carbono",
      "t3": "Cockpit integrado"
    },
    "bike-frame": {
      "slot": "Cuadro",
      "blurb": "Más ligero y rígido: cada pedalada cuenta.",
      "t0": "Cuadro de acero",
      "t1": "Cuadro de aluminio",
      "t2": "Cuadro de carbono",
      "t3": "Cuadro de crono de carbono"
    },
    "bike-power": {
      "slot": "Potencia",
      "blurb": "Entrena por vatios, no por sensaciones.",
      "t0": "Sin potenciómetro",
      "t1": "Potenciómetro de una biela",
      "t2": "Potenciómetro doble",
      "t3": "Potenciómetro doble y rodillo inteligente"
    },
    "swim-goggles": {
      "slot": "Gafas",
      "blurb": "Ve la línea, encuentra la boya.",
      "t0": "Gafas básicas",
      "t1": "Gafas antivaho",
      "t2": "Gafas espejadas",
      "t3": "Gafas de competición"
    },
    "swim-paddles": {
      "slot": "Palas",
      "blurb": "Más agua por brazada, más fuerza de tracción.",
      "t0": "Sin palas",
      "t1": "Palas de dedos",
      "t2": "Palas pequeñas",
      "t3": "Palas grandes"
    },
    "swim-buoy": {
      "slot": "Pull y aletas",
      "blurb": "Aísla los brazos y luego las piernas.",
      "t0": "Sin pull",
      "t1": "Pull buoy",
      "t2": "Pull y aletas",
      "t3": "Pull, aletas y tubo"
    },
    "swim-wetsuit": {
      "slot": "Neopreno",
      "blurb": "Flota más y nada más recto en aguas abiertas.",
      "t0": "Sin neopreno",
      "t1": "Neopreno sin mangas",
      "t2": "Neopreno completo",
      "t3": "Neopreno de competición"
    },
    "run-shoes": {
      "slot": "Zapatillas",
      "blurb": "La pieza de material que todo corredor nota.",
      "t0": "Zapatillas viejas",
      "t1": "Zapatillas de rodaje",
      "t2": "Zapatillas de ritmo",
      "t3": "Zapatillas de carbono"
    },
    "run-watch": {
      "slot": "Reloj",
      "blurb": "Ritmo, pulso y parciales en la muñeca.",
      "t0": "Sin reloj",
      "t1": "Reloj GPS",
      "t2": "GPS y banda de pulso",
      "t3": "Reloj multideporte"
    },
    "run-kit": {
      "slot": "Ropa",
      "blurb": "Ropa ligera que no roza en el kilómetro 30.",
      "t0": "Camiseta de algodón",
      "t1": "Ropa técnica",
      "t2": "Ropa ligera",
      "t3": "Camiseta de competición"
    },
    "run-recovery": {
      "slot": "Recuperación",
      "blurb": "Recupera antes y vuelve a correr antes.",
      "t0": "Sin material de recuperación",
      "t1": "Rodillo de espuma",
      "t2": "Pistola de masaje",
      "t3": "Botas de presoterapia"
    },
    "gym-belt": {
      "slot": "Cinturón",
      "blurb": "Más estabilidad en las series pesadas.",
      "t0": "Sin cinturón",
      "t1": "Cinturón de nailon",
      "t2": "Cinturón de cuero",
      "t3": "Cinturón de palanca"
    },
    "gym-shoes": {
      "slot": "Zapatillas",
      "blurb": "Una base estable bajo la barra.",
      "t0": "Zapatillas de correr",
      "t1": "Zapatillas planas",
      "t2": "Zapatillas de halterofilia",
      "t3": "Zapatillas de competición"
    },
    "gym-sleeves": {
      "slot": "Straps y rodilleras",
      "blurb": "Agarre y articulaciones que aguantan la sesión.",
      "t0": "Sin straps",
      "t1": "Straps",
      "t2": "Straps y rodilleras",
      "t3": "Straps, rodilleras y muñequeras"
    },
    "gym-bar": {
      "slot": "Barra",
      "blurb": "Una barra que no resbala y discos que pesan lo que dicen.",
      "t0": "Cualquier barra",
      "t1": "Magnesio",
      "t2": "Magnesio y buena barra",
      "t3": "Barra y discos calibrados"
    }
  },
  "kit": {
    "moske-navy": "MOSKE marino",
    "moske-sand": "MOSKE arena",
    "moske-crimson": "MOSKE carmesí",
    "moske-climber": "MOSKE escalador",
    "moske-pro": "MOSKE pro negro"
  },
  "signIn": "Inicia sesión para montar tu material. Las monedas salen del entrenamiento que suma XP, y tu material se guarda en tu cuenta.",
  "offline": "Estás sin conexión. Puedes mirar; para comprar hace falta conexión.",
  "disciplines": "Disciplinas",
  "disciplineBoost": "Mejora de material",
  "ofCap": "de {cap} máx.",
  "next": "Siguiente",
  "maxed": "Nivel máximo",
  "noBoost": "Sin mejora aún",
  "buyAria": "Comprar {name} por {cost} monedas, {boost} de XP en esta disciplina",
  "kitsNote": "Combinaciones de color para tu atleta. Cambian tu aspecto, no tu XP.",
  "wear": "Ponerla",
  "wearing": "Puesta",
  "honest": "El material y los geles mejoran tus propios niveles. La clasificación cuenta la XP base, igual para todos.",
  "bought": "Comprado.",
  "boughtBoost": "Montado: {boost} de XP en esta disciplina.",
  "err": {
    "not_signed_in": "Inicia sesión para usar MATERIAL.",
    "unknown_item": "Ese artículo no está en el taller.",
    "starter": "Ya tienes el material de serie.",
    "owned": "Ya lo tienes.",
    "tier_locked": "Compra antes el nivel anterior.",
    "insufficient": "Aún no tienes monedas suficientes.",
    "offline": "Estás sin conexión. Para comprar hace falta conexión.",
    "demo": "Modo demo: no se compra nada.",
    "generic": "No ha salido bien. Inténtalo de nuevo.",
    "fuel_full": "Ya llevas el máximo de eso.",
    "fuel_none": "No te queda. Compra antes.",
    "fuel_active": "Ya tienes nutrición activa.",
    "fuel_limit": "Has llegado al límite de eso esta semana.",
    "unknown_market": "Ese mercado no está aquí.",
    "not_owned": "Compra ese mercado primero.",
    "market_empty": "Aún no hay nada que recoger.",
    "wallet_full": "Tu almacén de monedas está lleno.",
    "market_max": "Ese mercado ya está en su nivel máximo.",
    "unknown_room": "Esa sala no está aquí.",
    "coming_soon": "La ampliación de esa sala llegará pronto.",
    "unknown_size": "Ese tamaño no está disponible.",
    "needs_16": "Amplíala primero a 16 × 16."
  },
  "shop": "Tienda de material",
  "inventory": "Inventario",
  "openShop": "Abrir la tienda de material",
  "openInventory": "Abrir tu inventario",
  "tab": {
    "gear": "Material",
    "clothes": "Ropa",
    "fuel": "Nutrición"
  },
  "res": {
    "aria": "Monedas {coins}, carbohidratos {carbs} g, cada uno guarda hasta {cap}"
  },
  "buyFuelAria": "Comprar {name} por {cost} gramos de carbohidratos",
  "buyKitAria": "Comprar {name} por {cost} monedas",
  "use": "Usar",
  "fuelWhy": {
    "active": "Ya tienes nutrición activa",
    "limit": "Agotado esta semana",
    "none": "No te queda"
  },
  "fuelOn": "{name}: +{pct}% de XP durante {h} horas",
  "fuelOnNext": "{name}: +{pct}% de XP en tu próximo entrenamiento",
  "nextWorkout": "Próximo entreno",
  "fuelWaitingAria": "{name} tomado: +{pct}% de XP en tu próximo entrenamiento",
  "fuelActiveAria": "{name} activo: quedan {time}, +{pct}% de XP",
  "clothesNote": "Equipación para tu atleta, con monedas. Cambia tu aspecto, no tu XP.",
  "fuelNote": "La nutrición se compra con carbohidratos, una activa a la vez. Un gel potencia tu próximo entrenamiento, cuando llegue; la comida potencia cada sesión durante unas horas.",
  "toShop": "Ir a la tienda",
  "invNoFuel": "Aún no tienes nutrición.",
  "invNoClothes": "Aún no tienes ropa.",
  "invNoGear": "Por ahora, solo el material de serie.",
  "fuel": {
    "gel": {
      "name": "Gel energético",
      "blurb": "El azul. Un chute rápido para una sesión dura."
    },
    "energy-bar": {
      "name": "Barrita energética",
      "blurb": "Avena y miel para una mañana larga."
    },
    "pasta": {
      "name": "Plato de pasta",
      "blurb": "Carga de hidratos para un gran día de entreno."
    },
    "gel-caffeine": {
      "name": "Gel con cafeína",
      "blurb": "El rojo: cafeína e hidratos para un esfuerzo más intenso."
    },
    "gel-race": {
      "name": "Gel de carrera",
      "blurb": "El dorado. Guárdalo para la sesión que importa."
    },
    "rice-cake": {
      "name": "Pastel de arroz",
      "blurb": "Arroz pegajoso envuelto en papel de aluminio, el tentempié de los pros."
    },
    "recovery-shake": {
      "name": "Batido de recuperación",
      "blurb": "Proteína e hidratos para volver más fuerte mañana."
    }
  }
};

// feats (js/core/feats.js, docs/FEATS.md)
es.feat = {
  "run-10k": {
    "name": "10 km corriendo",
    "blurb": "Diez kilómetros del tirón."
  },
  "run-5k-25": {
    "name": "5 km en menos de 25",
    "blurb": "Cinco kilómetros en 25:00 o menos."
  },
  "run-5k-22": {
    "name": "5 km en menos de 22",
    "blurb": "Cinco kilómetros en 22:00 o menos."
  },
  "run-5k-20": {
    "name": "5 km sub-20",
    "blurb": "Cinco kilómetros por debajo de 20 minutos. La que todos persiguen."
  },
  "run-10k-50": {
    "name": "10 km en menos de 50",
    "blurb": "Diez kilómetros en 50:00 o menos."
  },
  "run-10k-45": {
    "name": "10 km en menos de 45",
    "blurb": "Diez kilómetros en 45:00 o menos."
  },
  "run-half": {
    "name": "Media maratón",
    "blurb": "21,1 km en una sola carrera."
  },
  "run-30k": {
    "name": "30 km corriendo",
    "blurb": "Treinta kilómetros en una sola carrera."
  },
  "run-marathon": {
    "name": "Maratón",
    "blurb": "42,2 km en una sola carrera."
  },
  "run-month-50": {
    "name": "Mes de carrera",
    "blurb": "400 XP corriendo en un mes natural."
  },
  "run-month-100": {
    "name": "Gran mes de carrera",
    "blurb": "800 XP corriendo en un mes natural."
  },
  "bike-50": {
    "name": "Salida de 50 km",
    "blurb": "Cincuenta kilómetros en una salida."
  },
  "bike-100": {
    "name": "Centenaria",
    "blurb": "Cien kilómetros en una salida."
  },
  "bike-160": {
    "name": "Gran fondo",
    "blurb": "160 km en una salida."
  },
  "bike-climb-2000": {
    "name": "Día de 2.000 m",
    "blurb": "Dos mil metros de desnivel en una salida."
  },
  "bike-40kph": {
    "name": "A 40 por hora",
    "blurb": "Veinte kilómetros o más a 40 km/h de media en movimiento."
  },
  "bike-hc": {
    "name": "Fuera de categoría",
    "blurb": "Un puerto HC entero de un tirón."
  },
  "bike-month-200": {
    "name": "Mes de bici",
    "blurb": "800 XP en bici en un mes natural."
  },
  "bike-month-500": {
    "name": "Gran mes de bici",
    "blurb": "2.000 XP en bici en un mes natural."
  },
  "swim-1k": {
    "name": "1 km nadando",
    "blurb": "Un kilómetro en un solo entreno de natación."
  },
  "swim-1k-steady": {
    "name": "Kilómetro seguido",
    "blurb": "Un kilómetro casi sin pararte en la pared."
  },
  "swim-2k": {
    "name": "2 km nadando",
    "blurb": "Dos kilómetros en un solo entreno."
  },
  "swim-1k-145": {
    "name": "Ritmo 1:45",
    "blurb": "Un kilómetro o más a 1:45 los 100 m."
  },
  "swim-month-10": {
    "name": "Mes de natación",
    "blurb": "300 XP nadando en un mes natural."
  },
  "gym-25": {
    "name": "25 sesiones",
    "blurb": "Veinticinco sesiones de gimnasio que dieron XP."
  },
  "gym-100": {
    "name": "100 sesiones",
    "blurb": "Cien sesiones de gimnasio que dieron XP."
  },
  "gym-bench-1": {
    "name": "Press con tu peso",
    "blurb": "Press de banca con tu peso corporal, de 1 a 5 repeticiones."
  },
  "gym-squat-15": {
    "name": "Sentadilla 1,5×",
    "blurb": "Sentadilla con vez y media tu peso corporal."
  },
  "gym-dead-2": {
    "name": "Peso muerto doble",
    "blurb": "Peso muerto con el doble de tu peso corporal."
  },
  "cross-four-weeks": {
    "name": "Cuatro de cuatro",
    "blurb": "Correr, bici, nadar y gimnasio todas las semanas durante cuatro semanas."
  },
  "cross-olympic-day": {
    "name": "Día olímpico",
    "blurb": "Nadar 1,5 km, 40 km en bici y correr 10 km el mismo día."
  },
  "cross-iron-day": {
    "name": "Día Ironman",
    "blurb": "Nadar 3,8 km, 180 km en bici y correr 42,2 km el mismo día."
  },
  "cross-race": {
    "name": "Día de carrera",
    "blurb": "Una carrera de verdad, planificada y marcada como carrera en Strava."
  }
};

es.feat.ui = {
  "title": "Trofeos",
  "sports": "Deportes",
  "sport": {
    "bike": "Bici",
    "swim": "Nadar",
    "run": "Correr",
    "gym": "Gym",
    "cross": "Combinado"
  },
  "boardAria": "Tablón de trofeos: {n} de {total} logros. Abrir la vitrina",
  "ofWon": "de {total} conseguidos",
  "check": "Comprobar",
  "signedOut": "Sin sesión iniciada: esto es lo que ganarían tus entrenos. Inicia sesión y el servidor te los da.",
  "honest": "Solo cuentan los entrenos grabados en Strava, nunca metidos a mano ni en máquina (pesas: registradas en la app, con el check-in del gimnasio). Los números imposibles se ignoran sin más.",
  "km": "{n} km",
  "m": "{n} m",
  "kmh": "{n} km/h",
  "rest": "{n}% de descanso",
  "per100": "{t} /100 m",
  "kg": "{n} kg",
  "sessions": "{n} sesiones",
  "weeks": "{n} semanas",
  "reward": "Desbloquea: {item}",
  "rewardTrio": "Con los otros dos levantamientos: {item}",
  "logged": "Registrado",
  "strava": "Strava",
  "whole": "actividad completa",
  "session": "Ver el entreno",
  "nearAria": "Tu mejor marca {best}, objetivo {target}",
  "best": "Tu mejor marca: {best} · objetivo {target}",
  "notYet": "Todavía no hay ningún entreno que cuente.",
  "needsTitle": "Para los logros de fuerza",
  "bodyweight": "Peso corporal (kg)",
  "saveWeight": "Guardar",
  "weightLogged": "Último registro: {date}. Cada levantamiento se compara con el peso más alto que registraste en los 30 días anteriores.",
  "weightWhy": "Registra tu peso: cada levantamiento se compara con el peso más alto que registraste en los 30 días anteriores.",
  "weightSaved": "Peso guardado: {kg} kg",
  "checkinOn": "El check-in del gimnasio está activado: los entrenos en tu gimnasio llevan el pin.",
  "checkinOff": "Los logros de fuerza necesitan el pin del check-in del gimnasio.",
  "checkinTurnOn": "Activarlo",
  "won": "Logro conseguido",
  "itemsTitle": "Se ganan, no se compran",
  "itemsNote": "No se pueden comprar. Cada uno sale de un logro, con los colores de la temporada en que lo consigues, y esos colores no vuelven.",
  "itemHow": "Cómo se gana:",
  "itemWon": "Ganado, con los colores de esa temporada",
  "itemOwned": "Tuyo",
};
es.featItem = {
  "kit-run-sub20": "Equipación sub-20 de carrera",
  "kit-gran-fondo": "Equipación ciclista Gran Fondo",
  "kit-iron": "Equipación Iron",
  "trisuit-limited": "Trimono edición limitada",
  "singlet-lifting": "Maillot de halterofilia",
  "shirt-finisher": "Camiseta de finisher",
  "cap-run": "Gorra de carrera MOSKE",
  "cap-climber": "Gorra de escalador",
  "cap-training": "Gorra de entreno MOSKE",
  "frame-olympic": "Marco olímpico",
  "frame-race": "Marco de dorsal"
};

// challenges (js/core/challenges.js, docs/CHALLENGES.md)
es.ch = {
  "rule": {
    "distance": "Más kilómetros {sport}",
    "xp": "Más XP base {sport}",
    "sessions": "Más días {sport}",
    "fastest": "El {dist} más rápido ({sport})",
    "longest": "El entreno {sport} más largo, hasta {target}",
    "climb": "Más metros de desnivel {sport}",
    "segment": "El más rápido en el segmento {segment}"
  },
  "sportWord": {
    "any": "entrenando",
    "run": "corriendo",
    "bike": "en bici",
    "swim": "nadando"
  },
  "dist": {
    "5k": "5 km",
    "10k": "10 km",
    "half": "media maratón",
    "20k": "20 km",
    "40k": "40 km",
    "1k": "1 km",
    "marathon": "maratón",
    "100k": "100 km",
    "400m": "400 m",
    "2k": "2 km"
  },
  "minutes": "{n} min",
  "payWinner": "el ganador se lo lleva todo",
  "payPlaces": "premio a los primeros {split}",
  "ruleLine": "{what}, {when}, solo Strava · {pay}"
};

// the challenge screens (js/app/challenges-view.js)
es.chx = {
  "title": "Retos",
  "new": "Nuevo reto",
  "newAria": "Publicar un reto",
  "you": "Tú",
  "athlete": "Atleta",
  "signIn": "Inicia sesión para retar a otros atletas.",
  "loading": "Cargando…",
  "none": "Aún no hay retos. Publica el primero.",
  "honest": "Solo monedas, nunca se compran ni se cobran. Solo cuentan entrenos grabados en Strava, nunca en un día de descanso planificado, nunca gimnasio.",
  "sec": {
    "invites": "Retos para ti",
    "live": "Abiertos y en marcha",
    "done": "Terminados"
  },
  "gone": "Este reto ya no está disponible.",
  "kind": {
    "best": "El entreno más largo",
    "points": "Más puntos",
    "distance": "Más distancia",
    "xp": "Más XP",
    "sessions": "Más entrenos",
    "fastest": "El más rápido",
    "longest": "El entreno más largo",
    "climb": "Más desnivel",
    "segment": "Rey del segmento"
  },
  "sport": {
    "tri": "Triatlón",
    "any": "Cualquiera (correr, bici, nadar)",
    "run": "Carrera",
    "bike": "Ciclismo",
    "swim": "Natación"
  },
  "phase": {
    "open": "Abierto",
    "running": "En marcha",
    "resolving": "Resolviéndose",
    "settled": "Resuelto",
    "cancelled": "Cancelado"
  },
  "cardAria": "Reto: {rule}. Abrirlo",
  "stake": "Apuesta",
  "pot": "Bote",
  "free": "Gratis, sin apuesta",
  "inN": "{n} de {max} dentro",
  "youreIn": "Estás dentro",
  "full": "Completo",
  "joinFor": "Entrar · {n} monedas",
  "joinFree": "Entrar",
  "settled": "Resuelto",
  "wonCoins": "Ganaste {n} monedas",
  "toast": {
    "won": "Cerrado: quedaste {place}.º de {of} y ganaste {n} monedas.",
    "placed": "Cerrado: quedaste {place}.º de {of}. Tu apuesta fue al bote.",
    "noShow": "Cerrado: ninguna sesión tuya contó, así que tu apuesta fue al bote.",
    "void": "Nadie tuvo una sesión que contara. Se devolvieron todas las apuestas.",
    "cancelled": "Se canceló antes de empezar. Se te devolvió la apuesta."
  },
  "trophyBy": "{name} ganó un trofeo en este reto",
  "noShow": "sin entreno",
  "xp": "{n} XP",
  "days": {
    "one": "{n} día",
    "other": "{n} días"
  },
  "result": "Resultado",
  "void": "Anulado: nadie entrenó, todas las apuestas se devolvieron",
  "potLine": "Bote {pot} · comisión {fee} (se quema) · premio {prize} · {burned} quemadas en total",
  "cancelled": "Cancelado por quien lo creó. Todas las apuestas se devolvieron enteras.",
  "cancelledFew": "Cancelado: menos de dos personas entraron antes del inicio. Todas las apuestas se devolvieron enteras.",
  "standings": "Clasificación",
  "cut": "tope alcanzado",
  "lowerWins": "Gana el más bajo",
  "higherWins": "Gana el más alto",
  "endsOn": "termina el {date}",
  "settlesOn": "se resuelve el {date} (los entrenos que Strava sincronice tarde cuentan)",
  "when": "Cuándo",
  "who": {
    "room": "Cualquiera en General",
    "direct": "Amigos que elijo"
  },
  "whoIn": "Quién está",
  "howItWorks": "Cómo funciona",
  "term": {
    "strava": "Solo cuentan entrenos grabados en Strava: nunca metidos a mano, nunca en un día de descanso planificado, nunca gimnasio.",
    "noShow": "Si no tienes ningún entreno válido en el plazo, pierdes tu apuesta, que va al bote.",
    "ties": "Los empates comparten los puestos que ocupan. Los puestos con premio que nadie alcanza se reparten entre los demás.",
    "fee": "El {fee}% del bote es la comisión y desaparece.",
    "cap": "Lo que ganas cuenta como ingreso: si tu almacén de 10.000 monedas está lleno, el resto se pierde.",
    "refuse": "Puedes rechazar cualquier reto, o salirte antes de que empiece y recuperar tu apuesta. No cuesta nada."
  },
  "cancel": "Cancelar el reto",
  "cancelConfirm": "¿Cancelar este reto? Todas las apuestas se devuelven enteras.",
  "cancelledToast": "Reto cancelado. Todas las apuestas se devolvieron.",
  "leave": "Salir",
  "leaveRefund": "Salir y recuperar mi apuesta",
  "decline": "Rechazar",
  "left": "Hecho. No perdiste nada.",
  "joinTitle": "Entrar en este reto",
  "sure": "Apuesto {n} monedas y he leído cómo funciona",
  "notNow": "Ahora no",
  "stakeN": "Apostar {n} monedas",
  "joined": "Estás dentro. ¡A por ello!",
  "suggestions": "Sugerencias",
  "custom": "O créalo a tu manera",
  "tpl": {
    "weekend-long": "Salida larga del finde",
    "fast-5k": "El 5 km más rápido",
    "km-week": "Semana de kilómetros",
    "consistent": "El más constante",
    "xp-sprint": "Sprint de XP",
    "climb-month": "Desnivel del mes",
    "segment-king": "Rey del segmento"
  },
  "f": {
    "kind": "Reto",
    "sport": "Deporte",
    "dist": "Distancia",
    "target": "Cuenta hasta (minutos, máx. {max})",
    "segment": "Enlace al segmento de Strava",
    "segmentName": "Nombre del segmento (opcional)",
    "segmentPh": "strava.com/segments/123456…",
    "start": "Empieza",
    "days": "Días (1–28)",
    "stake": "Apuesta en monedas (0–{max})",
    "payout": "Premios",
    "who": "Quién puede entrar",
    "friends": "Invita a hasta {n} amigos"
  },
  "payout": {
    "winner": "El ganador se lo lleva todo",
    "top2": "1.º 65% · 2.º 35%",
    "top3": "1.º 50% · 2.º 30% · 3.º 20%"
  },
  "noFriends": "Primero añade amigos (en Ranking o Chat).",
  "stakeNote": "Todo el que entra apuesta {n} monedas. El {fee}% del bote se quema como comisión.",
  "post": "Publicar el reto",
  "postStake": "Publicar y apostar {n} monedas",
  "posted": "Reto publicado en General",
  "sent": "Reto enviado",
  "directSetting": "Dejar que mis amigos me reten directamente",
  "directSettingNote": "Desactivado: nadie puede enviarte un reto. Puedes seguir entrando en los de General.",
  "err": {
    "ranked_active": "Ya estás en 3 duelos clasificatorios. Termina uno primero.",
    "ranked_pair": "Os habéis enfrentado en los últimos 7 días. Busca a otra persona.",
    "ranked_stake": "Son más monedas de las que permite tu tablón.",
    "ranked_week": "Has llegado al límite semanal de monedas en la Clasificatoria.",
    "ranked_board": "Ese duelo está en el tablón de otro rango.",
    "not_signed_in": "Inicia sesión primero.",
    "offline": "Estás sin conexión. Los retos la necesitan.",
    "generic": "Algo ha fallado. Inténtalo otra vez.",
    "kind": "Elige un tipo de reto.",
    "sport": "Ese deporte no admite este tipo de reto (y el gimnasio nunca entra).",
    "window": "Un reto dura de 1 a 28 días.",
    "start": "Tiene que empezar mañana o después, como mucho dentro de 14 días.",
    "stake": "La apuesta va de 0 a 150 monedas.",
    "payout": "Elige cómo se reparten los premios.",
    "dist": "Elige una distancia.",
    "target": "Pon un objetivo que el deporte permita.",
    "segment": "Pega el enlace de un segmento de Strava.",
    "invitees": "Invita de 1 a 4 amigos.",
    "no_direct": "Uno de ellos no acepta retos directos.",
    "open_max": "Ya tienes 2 retos abiertos.",
    "room_day": "Hoy ya has publicado 3 retos. Prueba mañana.",
    "room_full": "General ya tiene 6 retos abiertos.",
    "full": "Este reto está completo.",
    "closed": "Ya ha empezado: no se puede entrar.",
    "joined": "Ya estás dentro.",
    "not_invited": "Este reto es solo para amigos invitados.",
    "not_found": "Este reto ya no está disponible.",
    "creator": "Lo creaste tú: cancélalo.",
    "not_yours": "Solo quien lo creó puede cancelarlo.",
    "age": "Las apuestas se abren 14 días después de registrarte.",
    "verified": "Para apostar necesitas 6 entrenos de Strava en los últimos 30 días.",
    "balance": "No tienes monedas suficientes.",
    "share": "Eso es más de la mitad de tus monedas.",
    "week": "Con esto pasarías de 300 monedas apostadas esta semana.",
    "pair": "Esta semana ya apostaste contra alguno de ellos (o tres veces este mes)."
  }
};

// ---- the long loop: workshop, base, props (docs/LOOP.md) ----
es.gear.tab["base"] = "Base";
es.gear.err["in_workshop"] = "Eso ya está en el taller.";
es.gear.err["has_next"] = "Saca antes de la cola el nivel de encima.";
es.gear.err["no_job"] = "Ese trabajo no está en tu taller.";
es.gear.err["job_done"] = "Ese trabajo ya ha terminado.";
es.gear.err["not_fitting"] = "Un gel solo termina el trabajo que se está montando ahora.";
es.loop = {
  "ws": {
    "title": "Taller",
    "bays": {
      "one": "{n} puesto",
      "other": "{n} puestos"
    },
    "bay": "Puesto {n}",
    "free": "Libre. Lo próximo que compres empieza aquí al momento.",
    "leftWord": "restantes",
    "skip": "Terminar con un gel",
    "cancel": "Cancelar",
    "remove": "Quitar",
    "removeAria": "Quitar {name} de la cola",
    "needGel": "Un gel termina el trabajo ya. No llevas ninguno.",
    "queue": "Esperando puesto",
    "startsAt": "Empieza a las {time} · puesto {bay}",
    "fittedAt": "Montado a las {time}",
    "rules": "Quitar un trabajo que no ha empezado es gratis. Cancelar a medio montar te lo devuelve todo la primera vez; después, el {pct} %.",
    "fitsIn": "Se monta en {time}",
    "h": "{h} h",
    "min": "{m} min",
    "hMin": "{h} h {m} min",
    "startedToast": "Ya en el puesto. Listo a las {time}.",
    "queuedToast": "En cola: empieza a las {start}, listo a las {time}.",
    "cancelFull": "¿Dejar de montarlo? Recuperas las {n} monedas.",
    "cancelPart": "¿Dejar de montarlo? Recuperas {n} de las {cost} monedas.",
    "cancelled": "Fuera del taller. Te devolvemos {n} monedas.",
    "fitted": "Montado",
    "fittedToast": "Listo en el taller",
    "readyN": {
      "one": "{n} cosa lista",
      "other": "{n} cosas listas"
    }
  },
  "quad": {
    "bike": "Velódromo",
    "run": "Pista",
    "swim": "Piscina",
    "gym": "Sala",
    "lv": "NV {n}",
    "aria": "{name}, nivel {n}. Ver lo que puedes construir aquí",
    "toNext": {
      "one": "{n} punto de obra para el nivel {lv}",
      "other": "{n} puntos de obra para el nivel {lv}"
    },
    "top": "Completo",
    "note": "Este nivel sube con lo que construyes aquí, no con la XP. Un mes tranquilo no le quita nada."
  },
  "prop": {
    "built": "Construido",
    "points": {
      "one": "+{n} punto de obra",
      "other": "+{n} puntos de obra"
    },
    "buyAria": "Construir {name} por {cost} monedas",
    "glows": "Se enciende al anochecer"
  }
};
es.prop = {
  "bike-rack": {
    "name": "Aparcabicis",
    "blurb": "Un sitio para las bicis que no sea el suelo."
  },
  "bike-stand": {
    "name": "Soporte de taller",
    "blurb": "Sujeta el cuadro para que el mecánico deje de arrodillarse."
  },
  "bike-tent": {
    "name": "Carpa de equipo",
    "blurb": "Sombra, una silla plegable y ambiente de carrera."
  },
  "bike-lights": {
    "name": "Focos",
    "blurb": "El patio sigue abierto de noche."
  },
  "run-water": {
    "name": "Avituallamiento",
    "blurb": "Vasos en una mesa, como en las carreras."
  },
  "run-gate": {
    "name": "Arco de cronometraje",
    "blurb": "Cada vuelta que pasa por debajo tiene tiempo."
  },
  "run-stand": {
    "name": "Grada",
    "blurb": "Tres filas de asientos y siempre alguien mirando."
  },
  "run-lights": {
    "name": "Focos de pista",
    "blurb": "Series al atardecer, con luz."
  },
  "swim-reel": {
    "name": "Carrete de corcheras",
    "blurb": "Corcheras puestas para las series serias."
  },
  "swim-clock": {
    "name": "Reloj de ritmo",
    "blurb": "La aguja grande que tiene toda piscina de club."
  },
  "swim-stand": {
    "name": "Grada de piscina",
    "blurb": "Asientos para el trofeo que organizarás algún día."
  },
  "gym-chalk": {
    "name": "Cuenco de magnesio",
    "blurb": "Agarre para los días pesados."
  },
  "gym-sound": {
    "name": "Equipo de música",
    "blurb": "Tu lista, a buen volumen."
  }
};

// ---- el ciclo largo, fases 3 y 4: base, colecciones, planos, prestigio (docs/LOOP.md) ----
es.gear.err["fragments_short"] = "Aún no tienes fragmentos suficientes para esa pieza.";
es.gear.err["prestige_level"] = "Esa disciplina aún no tiene el nivel para una estrella.";
es.gear.err["prestige_max"] = "Esa disciplina ya tiene todas las estrellas.";
es.loop.base = {
  "title": "Tu base",
  "islandAria": "Tus cuatro zonas",
  "quadAria": "{sport}: {quad} nivel {q}, nivel de deporte {n}, {won} de {total} logros. Entrar",
  "buildingAria": "Construyendo {name}",
  "lvl": "NV {n}",
  "hint": "Toca una zona para entrar.",
  "back": "Volver a tu base",
  "next": "Lo siguiente",
  "building": "En el taller",
  "workshopFree": "No hay nada en marcha. El taller está libre.",
  "more": {
    "one": "+{n} más",
    "other": "+{n} más"
  },
  "afford": "Monedas",
  "canBuy": {
    "one": "{n} cosa que puedes construir ya",
    "other": "{n} cosas que puedes construir ya"
  },
  "short": "{name}: te faltan {n} monedas",
  "feat": "El logro más cerca"
};
es.loop.col = {
  "title": "Colecciones",
  "note": "Todas las piezas de una disciplina en un nivel completan ese juego: un premio único en monedas y una placa en su tablón.",
  "bronze": "Juego de bronce",
  "silver": "Juego de plata",
  "gold": "Juego de oro",
  "aria": "{set}: {n} de {of} piezas",
  "bonus": "Premio al completarlo: {n} monedas",
  "paid": "{n} monedas cobradas · {date}",
  "boardAria": {
    "one": "{n} placa de juego",
    "other": "{n} placas de juego"
  }
};
es.loop.bp = {
  "title": "Planos",
  "note": "Cada misión que completas vale {n} fragmento. Elige una pieza rara como objetivo; cuando tengas suficientes, constrúyela. Nada es al azar.",
  "have": "Fragmentos: {n}",
  "price": {
    "one": "{n} fragmento",
    "other": "{n} fragmentos"
  },
  "aim": "Ir a por esta",
  "aiming": "tu objetivo",
  "progress": "{n} de {of} fragmentos",
  "left": "Faltan {n}",
  "ready": "Lista para construir",
  "pickOne": "Elige una pieza rara como objetivo",
  "build": "Construir",
  "builtToast": "Construida con su plano. Ya está en tu escena."
};
es.loop.prestige = {
  "title": "Prestigio",
  "starsAria": {
    "one": "{n} estrella de prestigio",
    "other": "{n} estrellas de prestigio"
  },
  "what": "Opcional. Vuelve {sport} al nivel 1 a cambio de una estrella en su tablón y un +{pct}% en cada sesión de {sport} a partir de entonces. Puedes hacerlo en el nivel {lv}.",
  "keeps": "Tu escenario, equipo, objetos, logros, monedas y Ranking quedan exactamente igual. Si nunca lo haces, no cambia nada.",
  "button": "Reiniciar {sport} por una estrella",
  "confirm": "¿Volver {sport} al nivel 1? Conservas tu escenario, equipo, logros y Ranking, y ganas una estrella y un +{pct}% en las sesiones de {sport} desde ahora. No se puede deshacer.",
  "done": "{sport}: una estrella nueva en el tablón.",
  "next": "Tu próxima estrella será posible en el nivel {lv}. Estás en el nivel {n}.",
  "max": "Todas las estrellas conseguidas."
};
es.prop["bike-podium"] = { "name": "Podio de oro", "blurb": "Tres escalones, el de arriba dorado. Construido con su plano." };
es.prop["run-statue"] = { "name": "Estatua del corredor", "blurb": "Un corredor dorado en plena zancada junto a la pista. Construida con su plano." };
es.prop["swim-blocks"] = { "name": "Poyete de oro", "blurb": "El poyete de salida de las finales. Construido con su plano." };
es.prop["gym-cabinet"] = { "name": "Vitrina de trofeos", "blurb": "Puertas de cristal, tiradores dorados y sitio para más. Construida con su plano." };

// ---- el complejo unificado (docs/COMPOUND.md) ----
es.cp = {
  "lvl": "Nivel {n}",
  "coinsAria": "{n} monedas",
  "carbsAria": "{n} g de carbohidratos",
  "roomsAria": "Salas",
  "nav": { "bike": "Ciclismo", "pool": "Natación", "run": "Carrera", "gym": "Gimnasio", "locker": "Vestuario y recuperación" },
  "room": { "gym": "Gimnasio", "pool": "Piscina", "bike": "Sala de bici", "run": "Sala de carrera", "locker": "Vestuario", "club": "Sala del club" },
  "item": { "coffee-machine": "Cafetera", "gel-stand": "Puesto de geles", "coffee-shop": "Cafetería", "smart-bike": "Tu bici", "smart-trainer": "Rodillo inteligente", "treadmill": "Cinta de correr", "road-bike-stand": "Bici en su pedestal", "trophy-gold-mountain": "Trofeo de la montaña de oro" },
  "rotate": "Gíralo para que mire al otro lado",
  "roledesc": "editor de la base",
  "vpAria": "Tu base. Arrastra para moverte, pellizca o usa los botones para hacer zoom. Toca un objeto para cogerlo.",
  "roomAlt": "{room}, nivel {n}",
  "roomAria": "{room}, nivel {n}, nivel de obra {q}. Abrir sus niveles",
  "lockerAria": "Vestuario, nivel {n}. Abrir tu inventario",
  "itemAria": "{name} en {room}. Tócalo para cogerlo",
  "itemSelAria": "{name}, cogido. Arrástralo, usa las flechas o las teclas de flecha; Escape para soltarlo",
  "selHint": "{name}: arrástralo o toca una flecha",
  "placed": "{name} movido a {room}",
  "why": {
    "bounds": "No puede atravesar una pared.",
    "blocked": "Ahí no: ahí no se puede poner nada.",
    "occupied": "Ya hay algo ahí."
  },
  "nudge": { "+u": "Mover una casilla a la derecha", "-u": "Mover una casilla a la izquierda", "+v": "Mover una casilla hacia delante", "-v": "Mover una casilla hacia atrás" },
  "needOne": "Deja al menos una sala."
};

// ---- misiones semanales, temporadas y el puesto (docs/LOOP.md §5) ----
es.gear.tab["stall"] = "Puesto";
es.gear.err["stall_gone"] = "Eso ya no está en el puesto: cambió a medianoche (UTC).";
es.gear.err["stall_only"] = "Eso solo se vende en el puesto del día.";
es.gear.err["mission_week"] = "Las misiones de esa semana ya no se pueden cobrar.";
es.gear.err["mission_unknown"] = "Esa misión no está en el tablón de esta semana.";
es.gear.err["mission_not_done"] = "Esa misión aún no está completa.";
Object.assign(es.cp.item, {
  "mission-board-bike": "Tablón de misiones", "mission-board-pool": "Tablón de misiones", "mission-board-run": "Tablón de misiones",
  "mission-board-gym": "Tablón de misiones", "mission-board-locker": "Tablón de misiones",
  "decor-plant": "Costilla de Adán", "decor-cooler": "Fuente de agua", "decor-bench": "Banco de vestuario", "decor-roller": "Estante de rulos",
  "decor-punchbag": "Saco de boxeo", "decor-shelf": "Estante de trofeos", "decor-towels": "Toallero", "decor-rug": "Alfombra del rayo"
});
es.mission = {
  "w-sessions-3": { "name": "Tres sesiones", "blurb": "Completa {n} sesiones verificadas esta semana." },
  "w-hours-4": { "name": "Cuatro horas", "blurb": "Entrena 4 horas esta semana, solo sesiones verificadas." },
  "w-km-40": { "name": "Cuarenta kilómetros", "blurb": "Haz {n} km esta semana corriendo, en bici o nadando." },
  "w-two-sports": { "name": "Dos deportes", "blurb": "Entrena {n} deportes distintos esta semana." },
  "w-long-90": { "name": "Una larga", "blurb": "Completa una sesión de 90 minutos o más." },
  "w-days-3": { "name": "Tres días", "blurb": "Entrena {n} días distintos esta semana." },
  "w-rest-2": { "name": "Dos días libres", "blurb": "Descansa {n} días completos esta semana. Un día cuenta cuando ha terminado." },
  "w-rest-1": { "name": "Un día libre", "blurb": "Descansa un día completo esta semana. Cuenta cuando ha terminado." },
  "w-recovery": { "name": "Sesión suave", "blurb": "Una sesión tranquila de 20 a 40 minutos. La recuperación cuenta." },
  "ui": {
    "title": "Tablón de misiones",
    "open": "Tablón de misiones",
    "thisWeek": "Esta semana",
    "nextWeek": "El tablón de la semana que viene",
    "daysLeft": { "one": "último día", "other": "quedan {n} días" },
    "training": "Entreno",
    "rest": "Descanso y recuperación",
    "restSame": "Las misiones de descanso y recuperación pagan exactamente lo mismo que las de entreno.",
    "count": "{n} de {of}",
    "hours": "{n} h de {of} h",
    "km": "{n} de {of} km",
    "rewardAria": "Paga {coins} monedas",
    "paid": "Cobrada",
    "paying": "Hecha",
    "paidToast": { "one": "Misión semanal cobrada", "other": "{n} misiones semanales cobradas" },
    "doneOf": "{n} de {of} misiones hechas"
  }
};
es.season = {
  "label": "Temporada · {year}",
  "name": { "almendro": "Almendro en flor", "alisio": "Alisios", "calima": "Calima", "mar-de-nubes": "Mar de nubes" },
  "daysLeft": { "one": "Último día de la temporada", "other": "Quedan {n} días de temporada" },
  "stat": { "xp": "XP", "sessions": "sesiones", "hours": "horas", "km": "km", "missions": "misiones", "feats": "hazañas", "coins": "monedas" },
  "kit": "Equipación {name}",
  "kitOwned": "Tuya para siempre. Póntela desde la pestaña Equipación.",
  "kitHow": "Completa {n} misiones semanales esta temporada para ganarla.",
  "kitHowNow": "{n} misiones semanales esta temporada",
  "kitHowLater": "Vuelve con su temporada",
  "kitProgress": "{n} de {of} misiones",
  "kitBlurb": "Los colores de una temporada. No se vende: se gana con misiones semanales en su temporada.",
  "kitsTitle": "Colores de temporada",
  "kitsNote": "Cada temporada tiene sus colores, que se ganan con {n} misiones semanales dentro de esa temporada. Una vez ganados son tuyos, aunque la temporada termine.",
  "keep": "Cuando termina la temporada ya no puedes ganar su equipación, pero nada de lo que ganaste desaparece.",
  "lastRecap": "Resumen de la temporada pasada",
  "recapTitle": "Resumen de temporada",
  "recapKeep": "Todo lo que hay aquí sigue siendo tuyo."
};
es.stall = {
  "today": "El puesto de hoy",
  "turns": "el siguiente en {time}",
  "soon": "El puesto abre pronto.",
  "owned": "Tuyo. Está en {room}.",
  "buyAria": "Comprar {name} por {cost} monedas",
  "size": "Ocupa {w} × {h} baldosas",
  "fair": "Un artículo al día, el mismo para todo el mundo, solo con monedas. La lista va en orden, así que puedes ver lo que viene.",
  "next": "Próximamente",
  "boughtToast": "Ya está en tus salas. Tócalo para moverlo.",
  "blurb": {
    "decor-plant": "Una costilla de Adán frondosa en una maceta azul marino. Todo vestuario necesita una.",
    "decor-cooler": "Agua fría junto a la pista, con vasos apilados.",
    "decor-bench": "Un banco largo de madera para atarse las zapatillas.",
    "decor-roller": "Tres rulos de espuma y una esterilla, para las zonas cargadas.",
    "decor-punchbag": "Un saco pesado en su soporte, con los guantes en la base.",
    "decor-shelf": "Sitio para tres copas y una medalla.",
    "decor-towels": "Toallas de piscina a rayas y unas gafas de repuesto.",
    "decor-rug": "Una alfombra azul marino con un rayo dorado. Se pueden poner cosas a su alrededor."
  }
};

// ---- clubes (docs/LOOP.md §6) ----
es.club = {
  "tab": "Club",
  "roomStart": "Aquí empieza la sala de tu club. Solo la leen sus miembros.",
  "title": "Clubes",
  "pitch": "Un club es un equipo pequeño, de hasta {n} personas, con su propia sala y su chat. Los trofeos de Ranked de todos suman los del club, y los clubes compiten en una clasificación. Nadie ve los días de los demás, y salir no cuesta nada.",
  "signIn": "Inicia sesión para crear un club o unirte a uno.",
  "loading": "Cargando tu club…",
  "invites": "Invitaciones",
  "invitedBy": "Te invita {name} · {n} en el club",
  "join": "Unirme",
  "declineAria": "Rechazar la invitación a {name}",
  "start": "Crear un club",
  "name": "Nombre",
  "namePh": "Los Alisios",
  "crestPick": "Escudo",
  "crest": { "wave": "Ola", "bolt": "Rayo", "peak": "Cumbre", "sun": "Sol", "wheel": "Rueda", "bird": "Pájaro" },
  "create": "Crear el club",
  "created": "Tu club está creado. Invita a gente desde su tablón.",
  "find": "Buscar un club",
  "findPh": "Buscar por nombre",
  "membersN": "{n} de {max} miembros",
  "inviteOnly": "Solo se entra por invitación: pide a alguien del club que invite a {me}.",
  "yourUsername": "tu usuario",
  "noneFound": "Aún no hay ningún club con ese nombre. Podrías crearlo tú.",
  "joined": "Ya estás dentro. Saluda en la sala del club.",
  "board": "Tablón",
  "boardAria": "Abrir el tablón de {name}",
  "week": "Esta semana, juntos",
  "hoursOf": "{n} de {of} h",
  "weekAria": "{n} de {of} horas esta semana",
  "weekDone": "Objetivo cumplido",
  "targetLabel": "Objetivo semanal (horas, todo el club)",
  "targetSave": "Fijar",
  "targetSet": "Objetivo fijado para esta semana.",
  "targetNote": "Cualquiera del club puede fijarlo. Si no, son {n} h por miembro. Solo cuentan las sesiones verificadas.",
  "relay": "Relevo",
  "relaysDone": { "one": "{n} ruta terminada", "other": "{n} rutas terminadas" },
  "route": { "gc-cumbre": "Por la cumbre", "gc-vuelta": "Vuelta a la isla", "gc-grande": "La gran vuelta" },
  "kmOf": "{n} de {of} km",
  "relayAria": "{n} de {of} km recorridos",
  "mapAlt": "Mapa de Gran Canaria con la ruta del relevo del club",
  "nextRoute": "Empezar la siguiente ruta: {name}",
  "relayNote": "La XP que cada uno gana corriendo, en bici o nadando hace avanzar al club. Sin apuestas ni plazos.",
  "members": "Quién está",
  "owner": "lo creó",
  "privacy": "El club ve los totales y tu nombre, nunca tus días.",
  "inviteLabel": "Invitar por usuario",
  "invite": "Invitar",
  "invited": "Invitación enviada a {name}.",
  "full": "El club está completo ({n}).",
  "leave": "Salir del club",
  "leaveConfirm": "¿Salir del club? No cuesta nada y no se avisa a nadie.",
  "left": "Has salido del club.",
  "see": "Ver",
  "notifInvite": "{name} te ha invitado a {club}",
  "err": {
    "not_signed_in": "Inicia sesión primero.",
    "already_in": "Ya estás en un club. Sal de él primero.",
    "name_short": "Ese nombre es demasiado corto.",
    "name_long": "Ese nombre es demasiado largo.",
    "name_chars": "Solo letras, números, espacios y . ' & -",
    "crest": "Elige un escudo.",
    "name_taken": "Ya hay un club con ese nombre.",
    "not_member": "No estás en ningún club.",
    "no_user": "Nadie tiene ese usuario.",
    "already_member": "Ya está en el club.",
    "full": "El club está completo ({n}).",
    "no_invite": "Esa invitación ya no está abierta.",
    "target": "Elige un objetivo entre 1 y 200 horas.",
    "relay_running": "La ruta aún no está terminada.",
    "generic": "Algo ha fallado. Inténtalo de nuevo."
  }
};

// ---- la tienda rediseñada (docs/SHOP.md) ----
es.shop = {
  "startsAt": "empieza a las {time}",
  "tier": "Nivel",
  "points": "Puntos de obra",
  "fragments": "Fragmentos",
  "locked": "BLOQUEADO",
  "size": "Tamaño",
  "max": "ALMACÉN LLENO",
  "maxShort": "MÁX",
  "owned": "Tuyo",
  "building": "En el taller",
  "shortCarbs": "Aún no tienes carbohidratos suficientes",
  "shortCoins": "Aún no tienes monedas suficientes",
  "useWhy": {
    "active": "Ya activo",
    "limit": "Límite semanal",
    "none": "No quedan"
  },
  "infoAria": "Sobre {name}",
  "useAria": "Usar {name} ahora",
  "storage": "Almacén",
  "coins": "Monedas",
  "carbs": "Carbohidratos",
  "walletCoins": "Tienes {n} monedas de {cap}",
  "walletCarbs": "Tienes {n} g de carbohidratos de {cap}",
  "fuelNote": "Cómpralo aquí; tómalo desde tu inventario cuando quieras el empujón.",
  "fact": {
    "now": "Ahora",
    "next": "Siguiente",
    "fit": "Tiempo en el taller",
    "light": "Luz",
    "where": "Dónde",
    "how": "Cómo conseguirlo",
    "boost": "Empujón",
    "when": "Funciona en",
    "nextWorkout": "tu próximo entreno",
    "forHours": "cada sesión durante {h} h",
    "limit": "Límite",
    "perWeek": { "one": "{n} por semana", "other": "{n} por semana" },
    "price": "Precio"
  }
};

es.chest = {
  "tier": {
    "common": "Común",
    "uncommon": "Poco común",
    "rare": "Raro",
    "epic": "Épico",
    "legendary": "Legendario",
    "mythic": "Mítico"
  },
  "box": {
    "common": "Bolsa de kit",
    "uncommon": "Nevera",
    "rare": "Mochila de ruta",
    "epic": "Caja épica",
    "legendary": "Cofre dorado",
    "mythic": "Cámara de carbono"
  },
  "diff": {
    "easy": "Sesión suave",
    "moderate": "Sesión constante",
    "hard": "Sesión dura",
    "brutal": "Sesión brutal"
  },
  "gift": "Un regalo",
  "preview": "Vista previa",
  "open": "ABRIR",
  "skip": "Saltar",
  "collect": "Recoger",
  "next": "Siguiente cofre (quedan {n})",
  "coins": "Monedas",
  "carbs": "Carbohidratos",
  "bonus": "Extra",
  "bonusOnly": "extra del cofre",
  "fromSession": "{n} de tu sesión",
  "hint": {
    "open": "Toca para abrir",
    "collect": "Toca para ver tus recompensas",
    "more": "Toca para ver más"
  },
  "banner": {
    "title": "¡Entreno registrado!",
    "one": "¡Has desbloqueado una {box}!",
    "many": "¡Has desbloqueado {n} cofres de recompensa!"
  },
  "home": {
    "eyebrow": "Recompensas listas",
    "title": "Las recompensas de tu última sesión están listas",
    "more": "{n} cofres esperando · el último: {box}",
    "aria": "Abre tus recompensas: {n} esperando"
  },
  "admin": {
    "title": "Admin · cofres de recompensa",
    "note": "Ver abre un cofre y no paga nada. Regalo crea un cofre real para ti (paga al abrirlo). Simular muestra el aviso que mostraría un entreno terminado.",
    "preview": "Ver",
    "gift": "Regalar",
    "previewAria": "Ver un cofre {tier} (no paga nada)",
    "giftAria": "Regálate un cofre {tier} real",
    "simulate": "Simular un entreno terminado",
    "gifted": "Te espera un cofre {tier}"
  }
};

es.cp.r3d = { "aria": "Girar al corredor", "left": "Girar a la izquierda", "right": "Girar a la derecha" };

es.city = {"sign": {"title": "ENTREGA", "aria": "Entregas en camino"}, "delivery": {"title": "Entregas", "tag": "En camino", "arrives": "Llega a las {time}", "none": "No hay nada en camino. Lo que compres en la tienda se entrega aquí."}};

es.city.parcel = {"title": "Entrega", "from": "Tu paquete ha llegado", "hint": "Toca para abrir", "inside": "Dentro", "collect": "Recoger", "next": "Siguiente paquete (quedan {n})", "aria": {"one": "Un paquete en la puerta. Tócalo para abrirlo.", "other": "{n} paquetes en la puerta. Tócalos para abrirlos."}};

es.city.market = {"upgrade": "Mejorar", "upgraded": "Mercado mejorado al nivel {n}.", "nextLevel": "Nivel {n}: {rate} por hora, guarda {cap}", "name": "Mercado", "title": "Mercado (Nivel {n})", "level": "Nivel {n}", "aria": "Mercado {n}", "collectAria": "Recoger {n} monedas", "collect": "Recoger", "buy": "Comprar", "info": "Info", "bought": "Mercado comprado. Desde ahora genera monedas.", "close": "Cerrar", "forSale": "En venta", "rate": "Producción", "perHour": "{n} por hora", "capacity": "Capacidad", "fullIn": "Lleno en", "full": "Lleno: recógelo", "price": "Precio", "about": "Tu mercado genera monedas por sí solo. Recógelas antes de que se llene: un mercado lleno deja de generar.", "aboutBuy": "Compra este mercado por {cost} monedas y generará monedas por ti, incluso en días de descanso.", "maxLevel": "Nivel máximo", "hm": "{h} h {m} min", "m": "{m} min"};
es.island = {"name": {"club": "Sede del club", "pool": "Piscina", "market": "Mercado", "mall": "Centro MOSKE", "stadium": "Clasificatoria", "fort": "Asedio y Guerra de clubes"}, "ruined": "{name}: en ruinas", "rebuild": "Reconstruir", "takes": "El mecánico tarda {h} horas", "soon": "Próximamente", "started": "El mecánico ya está en ello. Listo en {h} horas.", "building": "{name}: al mecánico le quedan {left}.", "buildingAria": "{name}: quedan {left}", "stall": "Puesto", "move": "Mover", "placeHint": "Toca un sitio para tu puesto", "cancel": "Cancelar", "bought": "Puesto colocado.", "moved": "Puesto movido.", "spotAria": "Sitio {n}"};
es.gear.err["unknown_piece"] = "Ese edificio no está en la isla.";
es.gear.err["unknown_spot"] = "Ese sitio no está en el mercado.";
es.gear.err["not_built"] = "Primero reconstruye el mercado.";

es.cp.expand = {"aria": "Amplía tus salas", "title": "Amplía tus salas", "about": "Lleva una sala de 8 × 8 a 16 × 16 y luego a 32 × 32: al final ocupa toda su planta, hasta la barandilla. Cada paso da sitio para cuatro veces más.", "size": "{from} × {from} → {to} × {to}", "sizeDone": "32 × 32", "buy": "Ampliar", "owned": "Ampliada", "soon": "Próximamente", "done": "{room} ampliada a {size} × {size}."};

// ---- base items, the stash and the trophy cabinet (docs/ITEMS-3D.md) ----
Object.assign(es.cp.item, {"lockers-t1": "Taquillas", "lockers-t2": "Taquillas T2", "drinks-fridge": "Nevera de bebidas", "massage-table": "Camilla de masaje", "ice-bath": "Baño de hielo", "trophy-cabinet-t1": "Vitrina de trofeos", "trophy-cabinet-t2": "Vitrina de trofeos T2", "dumbbell-rack": "Soporte de mancuernas", "kettlebell-set": "Juego de pesas rusas", "punching-bag": "Saco de boxeo", "rowing-machine": "Máquina de remo", "race-podium": "Podio de carrera", "shoe-rack": "Zapatero", "bike-workstand": "Soporte de taller", "start-block": "Poyete de salida", "treadmill-t1": "Cinta de correr T1", "treadmill-t2": "Cinta de correr T2", "treadmill-t3": "Cinta de correr T3", "treadmill-t4": "Cinta de correr T4", "coffee-machine-t1": "Cafetera T1", "coffee-machine-t2": "Cafetera T2", "coffee-machine-t3": "Cafetera T3"});
Object.assign(es.cp.item, {"room-pantry": "Despensa", "room-smoothie-bar": "Barra de batidos", "clan-bar-counter-long": "Barra larga", "clan-bar-counter-corner": "Barra de esquina", "clan-back-bar-shelves": "Estanterías de barra", "clan-beer-tap": "Grifo de cerveza", "clan-espresso-machine-vintage": "Cafetera espresso antigua", "clan-decanters": "Juego de licoreras", "clan-brass-till": "Caja registradora de latón", "clan-champagne-bucket": "Cubitera de champán", "clan-cake-stand": "Expositor de tartas", "clan-cocktail-station": "Puesto de cócteles", "clan-coffee-cart": "Carrito de café", "clan-chesterfield-sofa": "Sofá Chesterfield", "clan-chesterfield-armchair": "Sillón Chesterfield", "clan-wingback-chair": "Sillón orejero", "clan-corner-sofa": "Sofá rinconera", "clan-ottoman": "Puf de cuero", "clan-bar-stool": "Taburete de bar", "clan-leather-bench": "Banco de cuero", "clan-coffee-table": "Mesa de centro baja", "clan-side-table": "Mesita redonda", "clan-high-table": "Mesa alta de bar", "clan-card-table": "Mesa de cartas", "clan-chess-table": "Mesa de ajedrez", "clan-pool-table": "Mesa de billar", "clan-cue-rack": "Taquero", "clan-darts-board": "Diana de dardos", "clan-arcade-cabinet": "Máquina recreativa retro", "clan-pinball-machine": "Máquina de pinball", "clan-table-football": "Futbolín", "clan-shuffleboard": "Mesa de shuffleboard", "clan-jukebox": "Gramola", "clan-fireplace": "Chimenea", "clan-grandfather-clock": "Reloj de pie", "clan-globe-bar": "Mueble bar bola del mundo", "clan-bookcase": "Librería", "clan-upright-piano": "Piano vertical", "clan-gramophone": "Gramófono", "clan-phone-box": "Cabina roja", "clan-floor-lamp": "Lámpara de pie de latón", "clan-trophy-cabinet": "Vitrina de trofeos del club", "clan-penny-farthing": "Biciclo", "clan-potted-palm": "Palmera en maceta", "clan-persian-rug": "Alfombra persa", "clan-tartan-rug": "Alfombra de tartán"});
es.cp.menu = {"rotate": "Girar", "stash": "Guardar", "stashAria": "Guárdalo en tu almacén", "display": "Exponer"};
es.cp.size = {"btn": "Tamaño", "title": "Cambiar su tamaño", "w": "Ancho", "h": "Fondo", "reset": "Por defecto", "copy": "Copiar tamaños", "copied": "Tamaños copiados", "copyFail": "No se pudieron copiar"};
es.cp.stashed = "{name} está en tu almacén";
es.cp.display = {"title": "Vitrina de trofeos", "about": "Elige los {n} trofeos que verá la gente cuando visite tu base.", "shelfAria": "{n} de {slots} trofeos expuestos", "yours": "Tus trofeos", "none": "Primero gana un trofeo: te esperará aquí.", "full": "La vitrina está llena: caben {n}. Quita uno primero.", "remove": "Quita {name} de la vitrina"};
Object.assign(es.cp.expand, {"tapeOn": "Admin: ver el 8 × 8 con cinta", "tapeOff": "Admin: quitar la vista con cinta"});
es.gear.tab["stash"] = "Almacén";
Object.assign(es.gear, {"place": "Colocar", "placeAria": "Coloca {name} en esta sala", "invNoStash": "No hay nada guardado. Toca un objeto de tu base y pulsa Guardar.", "noRoomForIt": "Aquí no cabe. Prueba otra sala o guarda algo.", "clubInventory": "Objetos del club", "invNoClubStash": "Todos tus objetos del club están en la sala del club. Toca uno y pulsa Guardar para traerlo aquí."});

es.wardrobe = {
  "title": "Vestuario",
  "loading": "Preparando a tu atleta…",
  "loadFailed": "No se pudo cargar tu atleta. Revisa tu conexión y vuelve a abrir el vestuario.",
  "noGl": "Este dispositivo no puede mostrar 3D, pero puedes elegir tu aspecto igualmente.",
  "fit": {
    "open": "Ajustar accesorios",
    "title": "Ajustar accesorios",
    "item": "Pieza",
    "hair": "Pelo con ella",
    "move": "Mover",
    "view": {
      "front": "Frente",
      "three": "¾",
      "side": "Lado",
      "back": "Detrás"
    },
    "key": {
      "y": "Arriba",
      "z": "Adelante",
      "x": "Derecha",
      "s": "Tamaño",
      "rx": "Inclinar",
      "ry": "Girar",
      "rz": "Ladear"
    },
    "less": "Menos",
    "more": "Más",
    "reset": "Restablecer esta pieza",
    "copy": "Copiar todos los ajustes",
    "copied": "Ajustes copiados: pégaselos a Claude",
    "copyFail": "No se pudo copiar: selecciona el texto de abajo",
    "note": "Los ajustes se guardan en este móvil y se ven aquí en el juego al momento. Cópialos y pégaselos a Claude para que sean iguales para todos."
  },
  "dragHint": "Arrastra para girar", "tryNote": "Así te queda. Cómpralo para quedártelo.", "tryClose": "Cerrar",
  "tab": {
    "look": "Aspecto",
    "outfits": "Equipaciones",
    "gear": "Extras"
  },
  "class": "Clase",
  "classNote": "Tu clase define tus estadísticas. Algunas equipaciones son solo para una clase.",
  "body": "Cuerpo",
  "skin": "Piel",
  "eyes": "Ojos",
  "cls": {
    "endurance": "Resistencia",
    "hybrid": "Híbrido"
  },
  "bodies": {
    "male": "Hombre",
    "female": "Mujer"
  },
  "skins": {
    "fair": "Muy clara",
    "light": "Clara",
    "warm": "Cálida",
    "medium": "Media",
    "tan": "Morena",
    "brown": "Marrón",
    "deep": "Oscura",
    "ebony": "Ébano"
  },
  "hairColours": {
    "black": "Negro",
    "dark": "Castaño oscuro",
    "brown": "Castaño",
    "auburn": "Cobrizo",
    "blonde": "Rubio",
    "platinum": "Platino"
  },
  "eyeColours": {
    "brown": "Marrones",
    "hazel": "Avellana",
    "amber": "Ámbar",
    "green": "Verdes",
    "blue": "Azules",
    "grey": "Grises"
  },
  "outfitsNote": "Primero tus equipaciones. Las bloqueadas te dicen cómo conseguirlas.",
  "kind": {
    "starter": "Inicial",
    "shop": "Tienda",
    "blueprint": "Plano",
    "earned": "Ganada"
  },
  "how": {
    "starter": "La tiene todo el mundo",
    "shop": "Cómprala en la tienda",
    "blueprint": "Reúne la parte de arriba y la de abajo",
    "earned": "Gánala en retos y eventos"
  },
  "state": {
    "wearing": "Puesta",
    "soon": "Pronto para este cuerpo",
    "class": "Solo {cls}"
  },
  "none": "Ninguno",
  "buff": "Mejora",
  "slot": {
    "hair": "Pelo",
    "helmet": "Cascos",
    "shoes": "Zapatillas",
    "hat": "Gorras",
    "glasses": "Gafas",
    "watch": "Relojes"
  },
  "outfit": {
    "base": "Capa base",
    "tracksuit": "Chándal",
    "starter-tee": "Camiseta inicial",
    "navy-training": "Entreno marino",
    "white-gold": "Blanco y oro",
    "blue-half-zip": "Media cremallera azul",
    "sky-club": "Club celeste",
    "road-racer": "Corredor de asfalto",
    "distance": "Fondo",
    "iron-gym": "Gimnasio de hierro",
    "heavy-day": "Día pesado",
    "aero-suit": "Traje aero",
    "tri-pro": "Tri pro",
    "storm-shell": "Tormenta",
    "gold-line": "Línea dorada",
    "marathon-elite": "Maratón élite",
    "forge": "Forja",
    "first-finisher": "Primer finisher",
    "streak-keeper": "Guardián de la racha",
    "blomvelt-set": "Equipación Blomvelt",
    "kipchomba-set": "Equipación Kipchomba",
    "ledrick-set": "Equipación Ledrick",
    "mcintosh-set": "Equipación McIntosh",
    "pogaro-set": "Equipación Pogaro",
    "barkley-set": "Equipación Barkley",
    "ingebrecht-set": "Equipación Ingebrecht",
    "vanderpool-set": "Equipación Vanderpool",
    "sjoberg-set": "Equipación Sjoberg",
    "iden-set": "Equipación Iden",
    "kipyeko-set": "Equipación Kipyeko",
    "cantador-set": "Equipación Cantador",
    "marchetti-set": "Equipación Marchetti",
    "bellegrand-set": "Equipación Bellegrand",
    "twomey-set": "Equipación Twomey",
    "jornada-set": "Equipación Jornada",
    "vollenberg-set": "Equipación Vollenberg",
    "phelpman-set": "Equipación Phelpman",
    "frodemann-set": "Equipación Frodemann",
    "volt-set": "Equipación Volt",
    "vingeby-set": "Equipación Vingeby",
    "belmar-set": "Equipación Belmar",
    "charlesworth-set": "Equipación Charlesworth",
    "haul-set": "Equipación Haul",
    "vlieten-set": "Equipación Vlieten",
    "gomera-set": "Equipación Gomera",
    "endurano-set": "Equipación Endurano",
    "ruff-set": "Equipación Ruff",
    "brownlow-set": "Equipación Brownlow",
    "mula-set": "Equipación Mula",
      "clan-champion": "Campeón del club",
      "bomber-cargo": "Bómber y cargo",
      "diamond-tank": "Tirantes rombo",
      "blue-hoodie": "Sudadera azul",
      "teal-singlet": "Camiseta turquesa",
      "long-coat": "Abrigo largo",
      "moske-tracksuit": "Chándal MOSKE",
      "leather-camo": "Cuero y camuflaje",
      "green-leather": "Cuero verde",
      "striped-shirt": "Camisa de rayas",
      "stone-set": "Conjunto piedra",
      "maroon-hoodie": "Sudadera granate",
      "oversized-hoodie-joggers": "Sudadera ancha y jogger",
      "skate-tee-cargo": "Camiseta skate y cargo",
      "flannel-layers": "Franela por capas",
      "puffer-sweats": "Plumífero y chándal",
      "varsity-jacket": "Chaqueta universitaria",
      "coach-jacket-shorts": "Chaqueta de entrenador",
      "basketball-jersey": "Camiseta de baloncesto",
      "overalls": "Peto vaquero",
      "track-jacket-wide": "Chándal retro",
      "anorak": "Anorak",
      "knit-sweater-chinos": "Jersey grueso",
      "camp-shirt-shorts": "Camisa de verano",
      "zip-fleece": "Forro sherpa",
      "windbreaker-colourblock": "Cortavientos de colores",
      "longsleeve-layer": "Camisetas por capas",
      "shacket": "Sobrecamisa",
      "rugby-shirt": "Camiseta de rugby",
      "tie-dye": "Camiseta tie-dye",
      "quarter-zip": "Jersey de cremallera",
      "denim-jacket-sweats": "Vaquera y chándal",
      "gilet-layer": "Chaleco acolchado",
      "bowling-shirt": "Camisa de bolos",
      "cropped-hoodie-cargo-shorts": "Sudadera corta",
      "graphic-tee-parachute": "Camiseta MOSKE y paracaídas",
      "workwear-jacket": "Chaqueta de trabajo",
      "mesh-jersey-layer": "Camiseta de malla",
      "hiking-fleece": "Forro de montaña",
      "sweater-vest": "Chaleco de punto",
      "full-sweatsuit": "Chándal lila",
      "kimono-jacket": "Chaqueta kimono",
      "boyfriend-tee-cargo": "Camiseta ancha y cargo",
      "flannel-wide-jeans": "Franela y vaquero ancho",
      "track-set": "Chándal burdeos",
      "knit-sweater-wide": "Punto y pantalón ancho",
      "sherpa-fleece": "Sherpa crema",
      "windbreaker": "Cortavientos",
      "shacket-hoodie": "Sobrecamisa y sudadera",
      "tie-dye-sweatsuit": "Chándal tie-dye",
      "quarter-zip-wide": "Cremallera y ancho",
      "anorak-cargo": "Anorak amarillo",
      "gym-tank-shorts": "Camiseta de gimnasio",
      "compression-set": "Conjunto de compresión",
      "lifting-singlet": "Maillot de halterofilia",
      "cutoff-hoodie": "Sudadera sin mangas",
      "red-training": "Entreno rojo",
      "swim-jammers": "Bañador jammer",
      "race-swimsuit": "Bañador de competición",
      "rash-guard": "Licra de surf",
      "tri-wetsuit": "Neopreno de triatlón",
      "swim-parka": "Parka de natación",
      "road-kit": "Equipación de carretera",
      "chevron-kit": "Equipación chevron",
      "winter-cycling": "Ciclismo de invierno",
      "mtb-kit": "Equipación MTB",
      "sprint-skinsuit": "Mono de velocidad",
      "race-singlet": "Camiseta de carrera",
      "trail-kit": "Equipación de trail",
      "winter-run": "Carrera de invierno",
      "teal-tempo": "Tempo turquesa",
      "rain-shell-run": "Chubasquero de running",
      "club-blazer": "Blazer del club",
      "linen-summer": "Lino de verano",
      "cable-polo": "Polo de punto",
      "harrington": "Chaqueta Harrington",
      "club-cardigan": "Cárdigan de solapa",
      "grand-tour-leader": "Maillot de líder",
      "climber-polka": "Maillot de lunares",
      "aero-skinsuit": "Mono de contrarreloj",
      "gravel-kit": "Equipación gravel",
      "national-champ": "Maillot de campeón",
      "rain-cape-kit": "Maillot de lluvia",
      "track-pursuit": "Mono de pista",
      "retro-wool": "Lana retro",
      "sprint-jammers": "Jammer de velocidad",
      "swim-brief-classic": "Bañador clásico",
      "open-water-sleeveless": "Neopreno de aguas abiertas",
      "swim-deck-hoodie": "Chaqueta de equipo",
      "lifeguard": "Socorrista",
      "water-polo": "Waterpolo",
      "coastal-rash": "Licra costera",
      "tri-suit-navy": "Tritraje marino",
      "tri-suit-tropic": "Tritraje tropical",
      "ironman-finisher": "Tritraje finisher",
      "track-singlet": "Camiseta de pista",
      "marathon-mesh": "Malla de maratón",
      "club-blazer-skirt": "Blazer y falda",
      "summer-dress": "Vestido de verano",
      "tennis-dress": "Vestido de tenis",
      "wrap-dress": "Vestido cruzado",
      "knit-dress": "Vestido de punto"
  },
  "item": {
    "helmet-road": "Casco de carretera",
    "helmet-aero": "Casco aero",
    "helmet-blue": "Casco azul",
    "helmet-gold": "Casco dorado",
    "shoe-starter": "Zapatillas iniciales",
    "shoe-runner": "Zapatillas de asfalto",
    "shoe-racer": "Voladoras",
    "shoe-trail": "Zapatillas de trail",
    "shoe-lifter": "Zapatillas de halterofilia",
    "shoe-trainer": "Zapatillas de cross",
    "shoe-cycling": "Zapatillas de ciclismo",
    "shoe-gold": "Zapatillas doradas",
    "hat-cap-navy": "Gorra marina",
    "hat-cap-white": "Gorra blanca",
    "hat-visor": "Visera",
    "hat-beanie": "Gorro",
    "hat-bucket": "Gorro de pescador",
    "hat-gold": "Gorra de campeón",
    "hair-m-fade": "Degradado",
    "hair-m-crew": "Corte clásico",
    "hair-m-quiff": "Tupé",
    "hair-m-side-part": "Raya al lado",
    "hair-m-slick-back": "Hacia atrás",
    "hair-m-fringe": "Flequillo",
    "hair-m-spiky": "De punta",
    "hair-m-afro": "Afro",
    "hair-m-high-top": "High-top",
    "hair-m-cornrows": "Trenzas pegadas",
    "hair-m-curly-top": "Rizos arriba",
    "hair-m-waves": "Ondas",
    "hair-m-man-bun": "Moño",
    "hair-m-mohawk": "Cresta",
    "hair-m-surfer": "Surfero",
    "hair-m-mullet": "Mullet",
    "hair-m-locs": "Rastas",
    "hair-m-twists": "Twists",
    "hair-f-high-pony": "Coleta alta",
    "hair-f-pixie": "Pixie",
    "hair-f-bob": "Bob",
    "hair-f-afro-puffs": "Moños afro",
    "hair-f-dutch-braids": "Trenzas de raíz",
    "hair-f-space-buns": "Dos moños",
    "hair-f-top-knot": "Moño alto",
    "hair-f-curls": "Rizos",
    "hair-f-lob": "Bob largo",
    "hair-f-braid-pony": "Coleta de trenzas",
    "glasses-sport": "Gafas deportivas",
    "glasses-blue": "Pantalla azul",
    "glasses-gold": "Pantalla dorada",
    "glasses-casual": "Gafas de sol",
    "watch-basic": "Reloj deportivo",
    "watch-blue": "Reloj azul",
    "watch-gold": "Reloj dorado"
  }
};

// ---- drills and recovery in the base (docs/DRILLS.md) ----
es.drill = {
  "menu": "Entrenar",
  "menuRec": "Recuperar",
  "title": {
    "run": "Cinta de correr",
    "swim": "Piscina",
    "bike": "Bici"
  },
  "about": "Elige un nivel y pulsa Empezar. Tu atleta lo entrena en tiempo real. Termínalo para abrir el siguiente.",
  "level": "Nivel {n}",
  "line": "{km} km · {min} min",
  "paceLine": "{km} km en menos de {min} min",
  "lineM": "{m} m · {min} min",
  "paceLineM": "{m} m en menos de {min} min",
  "pace": "Bate el tiempo",
  "start": "Empezar nivel {n}",
  "stop": "Parar",
  "left": "Quedan {t}.",
  "busy": "Tu atleta ya está entrenando.",
  "busyRec": "Tu atleta se está recuperando.",
  "recIntro": "Elige una máquina y tu atleta se mete. Todo el club ve quién se está recuperando.",
  "recStart": "Entrar",
  "getOut": "Salir",
  "recIn": "Recuperando: {tool}",
  "recLeft": "Quedan {t}.",
  "soon": "Próximamente",
  "tool": {
    "massage-gun": "Pistola de masaje",
    "ice-bath": "Baño de hielo",
    "sauna": "Sauna",
    "compression-boots": "Botas de compresión",
    "hot-tub": "Jacuzzi",
    "massage-table": "Camilla de masaje",
    "float-pod": "Cápsula de flotación",
    "contrast-plunge": "Baño de contraste",
    "hydro-treadmill": "Cinta subacuática",
    "cryo": "Criocámara",
    "hyperbaric": "Cámara hiperbárica",
    "antigrav-treadmill": "Cinta antigravedad"
  },
  "err": {
    "busy": "Ya hay algo en marcha.",
    "locked": "Ese nivel aún no está abierto.",
    "unknown": "Eso aún no se puede usar."
  },
  "res": {
    "done": "Nivel {n} completado.",
    "doneOpened": "¡Nivel {n} completado! El nivel {next} está abierto.",
    "recovered": "{tool}: terminado."
  }
};

es.ranked = {
  "title": "Clasificatoria",
  "tier": {
    "placement": "Colocación",
    "bronze": "Bronce",
    "silver": "Plata",
    "gold": "Oro",
    "platinum": "Platino",
    "diamond": "Diamante",
    "champion": "Campeón"
  },
  "trophies": {
    "one": "{n} trofeo",
    "other": "{n} trofeos"
  },
  "toNext": "Faltan {n} para {tier}",
  "top": "El rango más alto",
  "placementLeft": "Colocación: duelo {n} de {of}",
  "placementNote": "Tus primeros {of} duelos te colocan. Hasta entonces juegas en el tablón de Bronce.",
  "post": "Publicar un duelo",
  "yours": "Tus duelos",
  "board": "Tablón {tier}",
  "boardEmpty": "Nadie de tu rango ha publicado un duelo todavía. ¡Publica el primero!",
  "boardNote": "Solo ves duelos de deportistas de tu rango.",
  "honest": "Solo cuentan entrenos de Strava: la XP que ganan, o los días que entrenas. Cada entreno cuenta con la misma intensidad. Sin potenciadores, sin equipo, sin bonus.",
  "how": "Cómo funciona la Clasificatoria",
  "term": {
    "trophies": "Ganar da +{win} trofeos, perder −{loss}. Un empate no cambia nada. No presentarse es perder.",
    "placement": "Tus primeros {n} duelos son de colocación, en el tablón de Bronce.",
    "pot": "Los dos ponen las mismas monedas. El ganador se lo lleva todo, menos un {fee}%.",
    "cap": "En el tablón {tier} un duelo lleva hasta {n} monedas por cabeza.",
    "limits": "Hasta {max} duelos a la vez, y los mismos dos deportistas una vez por semana."
  },
  "new": "Nuevo duelo",
  "f": {
    "kind": "Qué",
    "sport": "Deporte",
    "days": "Duración",
    "stake": "Monedas cada uno (hasta {max})",
    "dist": "Distancia",
    "target": "Objetivo (minutos, hasta {max})"
  },
  "days": {
    "one": "{n} día",
    "other": "{n} días"
  },
  "when": "Empieza mañana y dura {days}.",
  "postFree": "Publicar",
  "postStake": "Publicar por {n} monedas",
  "posted": "Duelo publicado en el tablón {tier}.",
  "stakeNote": "{n} monedas salen de tu cartera ahora. Si nadie lo acepta antes de que empiece, te las devolvemos."
};

es.mkt = {
  "title": "Mercados",
  "market": "Mercado {n}",
  "locked": "Nivel {n}",
  "empty": "Vacío",
  "buildLead": "Construye un mercado en este sitio. Vende lo que pongas mientras entrenas.",
  "buildMarket": "Construir mercado {n}",
  "levelInfo": "Nivel {l} · {open} huecos · {cap} por hueco",
  "upgrade": "Mejorar",
  "top": "Nivel máximo",
  "traffic": {
    "quiet": "Tranquilo",
    "busy": "Concurrido",
    "bustling": "Animado",
    "festival": "Festival"
  },
  "trafficNext": "{min} de {next} min esta semana",
  "trafficTop": "{min} min esta semana",
  "demand": "+30 % demanda",
  "specialty": "Especialidad +10 %",
  "collect": "Cobrar",
  "restock": "Reponer todo",
  "vip": "¡Día de brick! Un VIP comprará todo tu mejor mercado.",
  "vipGo": "Vender ×1,5",
  "buy": "Comprar",
  "sell": "Reponer",
  "shelfFull": "La estantería ya está llena",
  "onShelf": "Ya está en una estantería: tócala para rellenarla",
  "needsRestock": "El mercado {n} necesita reponer",
  "outOfStock": "El mercado {n} se ha quedado sin existencias",
  "collectAll": "Recoger de todos los mercados",
  "pick": "Elige una estantería",
  "cancel": "Cancelar",
  "soon": "Los mercados abren tras la próxima actualización. Desliza para actualizar.",
  "shops": {
    "gym": "Tienda de gimnasio",
    "bike": "Tienda de bici",
    "run": "Tienda de carrera",
    "swim": "Tienda de natación"
  },
  "sports": {
    "gym": "Gym",
    "bike": "Bici",
    "run": "Correr",
    "swim": "Nadar"
  },
  "put": "{n} × {item} en la estantería",
  "tapSpot": "Construye antes un mercado.",
  "lockedToast": "Se desbloquea con el mercado a nivel {n}.",
  "noneHeld": "No tienes ninguno. Compra antes.",
  "buyTitle": "Comprar {item}",
  "each": "{price} cada uno · se vende a {sell}",
  "heldNow": "Tienes {n}",
  "howMany": "Cuántos",
  "buyGo": "Comprar {n}",
  "storeFull": "Tu almacén guarda 1000 de cada artículo.",
  "bought": "Has comprado {n} × {item}",
  "emptyHint": "Elige un artículo abajo y pulsa Reponer.",
  "built": "¡El mercado {n} está abierto!",
  "upgraded": "El mercado {n} ya es nivel {l}",
  "collected": "+{n} monedas",
  "nothing": "Aún no se ha vendido nada.",
  "restocked": "Estanterías repuestas",
  "crateUsed": "Caja usada: estanterías llenas gratis",
  "vipDone": "¡El VIP ha pagado {n} monedas!",
  "crate": "Caja",
  "items": {
    "run-socks": "Calcetines de correr",
    "run-headband": "Cinta para el pelo",
    "run-cap": "Gorra de correr",
    "run-flask": "Botellín blando",
    "run-gels": "Geles energéticos",
    "run-trainers": "Zapatillas",
    "run-shorts": "Pantalón corto",
    "run-singlet": "Camiseta de tirantes",
    "run-belt": "Cinturón de carrera",
    "run-vest": "Chaleco de hidratación",
    "run-shades": "Gafas de sol",
    "run-hrstrap": "Banda de pulso",
    "run-watch": "Reloj deportivo",
    "run-racers": "Zapatillas de carbono",
    "run-gold-watch": "Reloj de oro",
    "bike-bottle": "Bidón",
    "bike-gloves": "Guantes de ciclismo",
    "bike-pump": "Bomba",
    "bike-repair": "Kit de reparación",
    "bike-cap": "Gorra de ciclismo",
    "bike-lights": "Luces",
    "bike-bars": "Barritas energéticas",
    "bike-jersey": "Maillot",
    "bike-shoes": "Zapatillas de ciclismo",
    "bike-helmet": "Casco",
    "bike-computer": "Ciclocomputador",
    "bike-pedals": "Pedales automáticos",
    "bike-aero": "Acoples",
    "bike-wheel": "Rueda de perfil",
    "bike-gold-frame": "Cuadro de oro",
    "swim-cap": "Gorro de natación",
    "swim-goggles": "Gafas de natación",
    "swim-plugs": "Tapones",
    "swim-towel": "Toalla",
    "swim-kickboard": "Tabla",
    "swim-buoy": "Pull buoy",
    "swim-paddles": "Palas",
    "swim-fins": "Aletas",
    "swim-snorkel": "Tubo frontal",
    "swim-mirror": "Gafas espejo",
    "swim-bag": "Bolsa de natación",
    "swim-robe": "Albornoz",
    "swim-trisuit": "Mono de triatlón",
    "swim-wetsuit": "Neopreno",
    "swim-gold-goggles": "Gafas de oro",
    "gym-rope": "Comba",
    "gym-bands": "Gomas elásticas",
    "gym-shaker": "Batidora",
    "gym-towel": "Toalla de gimnasio",
    "gym-mat": "Esterilla",
    "gym-gloves": "Guantes de pesas",
    "gym-roller": "Rodillo",
    "gym-dumbbells": "Mancuernas",
    "gym-kettlebell": "Pesa rusa",
    "gym-protein": "Proteína",
    "gym-medball": "Balón medicinal",
    "gym-belt": "Cinturón lumbar",
    "gym-massager": "Pistola de masaje",
    "gym-boots": "Botas de recuperación",
    "gym-gold-kettlebell": "Pesa rusa de oro"
  }
};
es.gear.err["locked"] = "Eso está bloqueado en este nivel de mercado.";
es.gear.err["too_many"] = "En tu almacén no caben tantos.";
es.gear.err["top_level"] = "Ese mercado ya está al nivel máximo.";
es.gear.err["nothing_to_put"] = "Ese hueco ya está lleno.";
es.gear.err["nothing_to_sell"] = "No hay nada en las estanterías para vender.";
es.gear.err["no_crate"] = "No te quedan cajas. Abre cofres para conseguir más.";
es.gear.err["no_brick"] = "El VIP solo viene en un día de brick.";

// los constructores de la base de una parcela (builders.js)
Object.assign(es.cp.item, { "builder-blue": "Caseta del constructor azul", "builder-red": "Caseta del constructor rojo", "builder-green": "Caseta del constructor verde", "builder-gold": "Caseta del constructor dorado" });
es.builder = {"title": "Constructores", "about": "Tus constructores hacen las obras de tu base. Empiezas con uno: contrata más aquí y pon sus casetas donde quieras en el césped, giradas como quieras.", "name": {"blue": "Constructor azul", "red": "Constructor rojo", "green": "Constructor verde", "gold": "Constructor dorado"}, "hired": "Contratado", "soon": "Pronto", "buyAria": "Contratar al {name} por {cost} monedas", "hiredToast": "ya trabaja para ti. Su caseta está en el césped: tócala para moverla o girarla."};

// the gel stand (gel-stand-view.js)
es.gels = {"title": "Puesto de geles", "level": "Nivel {n}", "close": "Cerrar", "music": "Música", "toMenu": "Volver a los geles", "about": "Elige un gel para preparar. Aumenta la XP de tu próximo entreno.", "preview": "Vista previa: los carbos y el stock de aquí se guardan en este dispositivo por ahora.", "boost": "+{n}% XP", "sportBoost": "+{n}% en {sport}", "cost": "{n} g de carbos", "locked": "Se abre en el nivel {n}", "free": "gratis", "buyAria": "Comprar un {ing} por {n} g de carbos", "start": "Empezar", "made": "{name} hecho", "bagged": "Está en tu bolsa. Actívalo antes de tu próximo entreno.", "again": "Hacer otro", "starsAria": "{n} de 3 estrellas", "sport": {"run": "carrera", "bike": "salida en bici"}, "name": {"classic": "Gel clásico", "honey": "Gel de miel", "caffeine": "Gel con cafeína", "maple": "Gel de arce", "beet": "Gel de remolacha", "hydro": "Gel hidro", "race": "Gel de carrera"}, "ing": {"malto": "Maltodextrina", "fructose": "Fructosa", "honey": "Miel", "maple": "Sirope de arce", "beet": "Zumo de remolacha", "salt": "Sal", "caffeine": "Cafeína", "water": "Agua"}, "step": {"pour": "Mide {ing}", "shake": "Echa {ing} con el cacillo", "salt": "Echa la sal con el cacillo", "drops": "{n} gotas de cafeína", "stir": "Remueve {n} veces", "fill": "Llena un sobre", "seal": "Ciérralo"}, "hint": {"pour": "Llena el vaso bajo su grifo y viértelo poco a poco en la jarra hasta la línea verde del medidor. Suelta para terminar.", "shake": "Arrastra un cacillo de su bandeja sobre la jarra y agítalo. Suelta en el verde.", "drops": "Coge el gotero de la barra y ponlo sobre la jarra. Suelta tras {n} gotas.", "stir": "Coge las varillas y remueve en círculos por la jarra.", "pouch": "Coge un sobre vacío de la caja y ponlo en la encimera.", "fill": "Arrastra la jarra sobre el sobre y mantén. Suelta en la línea roja.", "seal": "Coge la selladora y deslízala por la parte de arriba del sobre.", "snip": "Coge las tijeras y corta la bolsa por su línea de puntos. Se vierte sola."}, "judge": {"exact": "¡Exacto!", "good": "Bien", "over": "¡Te pasaste!", "under": "Te quedaste corto", "binned": "A la papelera"}, "unknown": "Un gel nuevo", "nextLevel": "El nivel {n} abre un gel nuevo y más fuerte.", "stepOf": "Paso {i} de {n}: {step}", "ready": "{n} pasos para hacerlo.", "menu": "Hacer geles", "upgrade": "Mejorar al nivel {n}", "buildHours": "{h} h de obra", "coinsHave": "Tienes {n} monedas", "upgradeGo": "Mejorar", "building": "Construyendo el nivel {n}", "buildKeeps": "el puesto sigue funcionando mientras", "finishNow": "Terminar ya", "hm": "{h} h {m} min", "ms": "{m} min {s} s", "topLevel": "Nivel máximo: todos los geles abiertos.", "readyGo": "Toca Empezar. ¿Se derramó? Arrastra la jarra a la papelera.", "restock": "Toca un tarro atenuado, o una bandeja con +, para reponerlo con carbos.", "dumped": "A la papelera. Repón y empieza de nuevo.", "making": "Haciendo un {name}…", "jugAria": "Jarra medidora. Arrástrala a la papelera para tirarla.", "slotAria": "{ing}, quedan {n}", "glassAria": "Vaso medidor, lleno al {n}%", "boxAria": "Caja de sobres vacíos", "sachetAria": "Una bolsa de {ing}. Córtala por su línea de puntos con las tijeras."};
es.floorPaint = {"locked": "Compra este suelo en la tienda: cada día sale uno.", "move": "Mover", "title": "Pintar el suelo", "open": "Pintar el suelo", "short": "Suelo", "brush": "Pintar", "rect": "Cuadro", "erase": "Borrar", "undo": "Deshacer", "done": "Listo", "mat": {"grass-lush": "Césped frondoso", "turf-stripes": "Césped a rayas", "gravel": "Grava", "stone-paving": "Losas de piedra", "cobble": "Adoquines", "slate": "Pizarra", "pebbles": "Guijarros", "composite-deck": "Tarima", "pool-deck": "Baldosa de piscina", "sand": "Arena", "clay-court": "Tierra batida", "rubber-track": "Pista roja", "blue-track": "Pista azul", "flowerbed": "Parterre", "club-parquet": "Parqué", "club-carpet": "Moqueta azul", "club-green-carpet": "Moqueta escocesa", "club-terrazzo": "Terrazo", "gym-mat": "Esterillas de gimnasio", "hall-wood": "Madera de pabellón", "polished-concrete": "Hormigón pulido", "locker-tiles": "Azulejos de vestuario", "spa-mosaic": "Mosaico de spa", "carpet-runner": "Moqueta estampada"}};
es.floorPaint.layer = {"floor": "Suelo", "walls": "Muros"};
es.walls = {"open": "Construir muros", "lay": "Muro", "left": "Quedan {n}", "full": "+5 al siguiente nivel", "style": {"brick": "Ladrillo", "glass": "Cristal", "hedge": "Seto", "panel": "Panel del club"}};
es.coffee = {"adminReset": "Reiniciar el café de los constructores y los clientes de hoy", "adminResetNote": "Admin, para pruebas: todos los constructores pueden tomar café otra vez y el recuento de clientes de hoy empieza de cero.", "adminResetDone": "Cafetería reiniciada", "title": "Cafetería", "level": "Nivel {n}", "close": "Cerrar", "preview": "Vista previa: las monedas de aquí se guardan en este dispositivo por ahora.", "menu": "Carta", "open": "Abierto", "closed": "Cerrado", "signOpen": "La cafetería está abierta. Toca para cerrarla.", "signClosed": "La cafetería está cerrada. Toca para abrirla.", "make": "Preparar café", "nextIn": "Siguiente cliente", "today": "{n} de {cap} servidos hoy", "allServed": "Ya están los {cap} de hoy. ¡Vuelve mañana!", "closedNote": "Cerrado: llama a un constructor para su café.", "builderAria": "Preparar un café para el constructor {who}", "back": "vuelve en {h} h", "builder": {"blue": "Azul", "red": "Rojo", "green": "Verde", "gold": "Dorado"}, "wants": "¡Un {drink}, por favor!", "starsAria": "{n} de 3 estrellas", "paid": "+{n} monedas", "cut": "Su próxima obra, {n} min más rápida", "next": "Siguiente", "swipeUp": "Desliza la taza hacia arriba para servirla", "hold": "Mantén", "brewStart": "Sacar el café", "brewStop": "Parar el café", "milk": "leche", "oat": "leche de avena", "drink": {"espresso": "espresso", "americano": "americano", "latte": "latte", "cappuccino": "capuchino", "iced-latte": "latte con hielo", "mocha": "moca", "flat-white": "flat white", "caramel-macchiato": "macchiato de caramelo", "affogato": "affogato", "cold-brew": "cold brew", "protein-mocha": "moca proteico", "honey-oat-latte": "latte de avena y miel"}, "syrup": {"vanilla": "vainilla", "caramel": "caramelo", "hazelnut": "avellana", "chocolate": "chocolate", "berry": "frutos rojos", "maple": "arce"}, "top": {"cream": "nata", "cocoa": "cacao", "cinnamon": "canela", "icecream": "helado"}, "hint": {"grind": "Mantén el botón para moler. Suelta cuando el café llegue a la línea discontinua.", "tamp": "Arrastra el portafiltro a la alfombrilla, coge el prensador y mantenlo sobre el café un segundo.", "lock": "Arrastra el portafiltro hasta la máquina.", "brew": "Toca el botón verde para sacar el café y tócalo otra vez para parar en el verde.", "water": "Mantén el grifo de agua caliente para completarlo. Suelta en el verde.", "carton": "Abre la nevera y echa la {milk} en la jarra.", "steam": "Mantén la jarra bajo el vaporizador. Suelta en el verde.", "pour": "Vierte la leche en la taza.", "ice": "Toca el cubo de hielo {n} veces.", "syrup": "{n} pulsaciones de {syrup}.", "top": "Añade {top}.", "serve": "Desliza la taza hacia arriba hasta la ventanilla."}, "judge": {"exact": "¡Perfecto!", "good": "Bien", "over": "¡Demasiado!", "under": "Muy poco", "wrongMilk": "¡Esa leche no!"}};
es.jobs = {"of": "Nivel {n} de {max}", "level": "Nivel {n}", "building": "Mejorando a nivel {n}", "top": "Nivel {n}: el máximo", "onIt": "{who} está en ello", "takes": "Tarda {t}", "hours": "{n} h", "days": "{n} días", "hm": "{h} h {m} min", "ms": "{m} min {s} s", "dh": "{d} d {h} h", "pick": "¿Quién lo construye?", "free": "Libre", "notHired": "Contrátalo en la tienda", "pickAria": "Constructor {who}: {note}", "closed": "Los constructores aún no pueden trabajar aquí: inicia sesión o vuelve a intentarlo pronto.", "nobody": "Todos tus constructores están ocupados.", "go": "Mejorar a nivel {n}", "started": "{who} ha empezado con {name}.", "upgrade": "Mejorar", "who": {"blue": "Azul", "red": "Rojo", "green": "Verde", "gold": "Dorado"}};
Object.assign(es.gear.err, {"unknown_target": "Eso no se puede mejorar.", "top": "Ya está al máximo.", "busy_target": "Ya hay un constructor en ello.", "not_hired": "Ese constructor aún no está contratado.", "builder_busy": "Ese constructor está ocupado."});

// the battle pass (js/app/battle-pass-view.js) and the skins' names (js/core/skins.js)
es.wardrobe.tab.skins = "Skins";
es.wardrobe.skinsOff = "Sin skin";
es.wardrobe.skinsNote = "Un skin es el personaje entero: mientras lo llevas, tu ropa, pelo y accesorios esperan debajo.";
es.wardrobe.skinsNone = "Los skins llegan con el pase de batalla, o sueltos en la tienda.";
es.wardrobe.skinPass = "Pase · mes {n}";
es.wardrobe.skinSpecial = "Especial";
es.bp = {"bannerOpen": "Ver los aspectos del mes: {name}", "viewTitle": "Este mes: {name}", "viewNote": "Compra el pase y elige uno.", "title": "Pase de batalla", "free": "Gratis", "pass": "Pase", "ok": "OK", "preview": "Ver el pase", "previewOff": "Ruta gratis", "level": "Nivel {n}", "bannerAlt": "Los skins del mes: {name}", "reward": {"coins": "Monedas", "carbs": "Carbos", "medals": "Medallas", "pb-token": "Ficha de récord", "chest": "Cofre", "bottle": "Botella", "xp-boost": "XP doble, 24 horas", "builder-rush": "Prisa de constructor", "coffee-voucher": "Café gratis", "gel-pack": "Pack de geles", "kit-token": "Descuento en la tienda", "frame": "Marco de perfil", "emote": "Gesto", "banner": "Estandarte del club", "decor": "Decoración del club"}};
es.skin = Object.assign(es.skin || {}, {"frostbite": "Frostbite", "heartbreaker": "Heartbreaker", "clover": "Clover", "sprout": "Sprout", "ronin": "Ronin", "surf-patrol": "Surf Patrol", "tiki": "Tiki", "solar-flare": "Solar Flare", "varsity": "Varsity", "pumpkin-pacer": "Pumpkin Pacer", "storm-chaser": "Storm Chaser", "gingerbread": "Gingerbread", "aurora": "Aurora", "masquerade": "Masquerade", "neon-ninja": "Neon Ninja", "bunny-bolt": "Bunny Bolt", "desert-wanderer": "Desert Wanderer", "shark-bait": "Shark Bait", "sunset-cruiser": "Sunset Cruiser", "reef-guardian": "Reef Guardian", "rock-golem": "Rock Golem", "bone-sprinter": "Bone Sprinter", "space-cadet": "Space Cadet", "nutcracker": "Nutcracker", "dragon-knight": "Dragon Knight", "mech-pilot": "Mech Pilot", "magma": "Magma", "galaxy": "Galaxy", "jackal": "Jackal", "wolf": "Wolf", "corsair": "Corsair", "street-racer": "Street Racer", "jungle": "Jungle", "yeti": "Yeti", "android": "Android", "phantom": "Phantom", "gladiator": "Gladiator", "streetwear": "Streetwear", "valkyrie": "Valkyrie", "mermaid": "Mermaid", "kunoichi": "Kunoichi", "star-idol": "Star Idol", "moon": "Moon", "lava-empress": "Lava Empress", "panther": "Panther", "kitsune": "Kitsune", "biker-punk": "Biker Punk", "neon-racer": "Neon Racer"});

export default es;

Object.assign(es.jobs, {"hallLow": "Primero mejora el vestuario a nivel {n}.", "hallGives": "Permite a tus otros edificios llegar a nivel {n}", "hallUpAria": "Vestuario, nivel {n}. Mejorarlo", "hallBusyAria": "Un constructor está llevando el vestuario a nivel {n}"});
Object.assign(es.gear.err, {"hall_low": "Primero mejora el vestuario."});
Object.assign(es.jobs, {"inUse": "El constructor está mejorando {name}: listo en {t}.", "busyOpen": "Mejorando"});
Object.assign(es.gear.err, {"idle": "Ese constructor no tiene trabajo.", "cooldown": "Esa habilidad aún está descansando."});
es.crewInfo = {"info": "Info", "infoAria": "Sobre el constructor {who}", "level": "Constructor", "role": {"blue": "Jefe de mecánicos", "red": "Especialista en velocidad", "green": "Compañero de equipo", "gold": "Maestro constructor"}, "about": {"blue": "Lleva el taller. Firme, cuidadoso, nunca deja un tornillo suelto.", "red": "Manos rápidas, pies más rápidos. Le encanta trabajar contra el reloj.", "green": "Ayuda a quien lo necesite y hace que todos terminen antes.", "gold": "Ha construido todo tipo de pistas. Los grandes trabajos son lo suyo."}, "ability": {"blue": "Trabajo urgente", "red": "Turbo", "green": "Trabajo en equipo", "gold": "Toque maestro"}, "does": {"blue": "Quita 1 hora a su trabajo.", "red": "Quita una cuarta parte del tiempo que le queda a su trabajo.", "green": "Quita 30 minutos a cada trabajo en marcha.", "gold": "Quita 3 horas a su trabajo."}, "rest": "Descansa {t} tras usarla", "job": "Trabajando en", "noJob": "Sin trabajo ahora", "noJobNote": "Las habilidades funcionan mientras tiene un trabajo.", "use": "Usar", "ready": "Lista", "again": "Lista en {t}", "used": "¡{who} usó {name}!", "soon": "Las habilidades llegan pronto.", "notHired": "Contrátalo en la tienda", "abilityHead": "Habilidad activa", "jobHead": "Trabajo", "stat": {"ability": "Habilidad", "effect": "Efecto", "rest": "Descanso", "status": "Estado"}, "effect": {"blue": "−1 h", "red": "−25%", "green": "−30 min cada", "gold": "−3 h"}, "status": {"busy": "Trabajando", "free": "Libre", "off": "Sin contratar"}, "useName": "Usar {name}"};
es.bottle = {"title": "Botellas", "note": "Las botellas salen de los cofres de entrenamiento: cuanto más raro el cofre, más y más fuertes. Solo funciona una de cada tipo a la vez.", "drink": "Beber", "drinkAria": "Beber {name}", "held": "Tienes", "effect": "Efecto", "strength": "Fuerza", "working": "Activa", "until": "Activa · quedan {t}", "charging": "Esperando tu próximo cofre", "none": "Aún no tienes botellas. Abre cofres de entrenamiento para encontrarlas.", "why": {"none": "Ninguna", "active": "Activa", "fuel": "Combustible activo", "idle": "Ningún constructor trabajando", "soon": "Muy pronto"}, "whyLong": {"none": "No tienes ninguna.", "active": "Todavía hay una activa.", "fuel": "Ya tienes otro combustible activo. Solo funciona uno a la vez.", "idle": "Ningún constructor está trabajando, así que se desperdiciaría.", "soon": "Esta aún no ha salido."}, "recovery-mix": {"name": "Mezcla de recuperación", "does": "Llena tu energía al máximo.", "effect": "Energía llena", "blurb": "Corta, aislada y helada. De vuelta en pie de un trago.", "drunk": "¡Energía llena!"}, "electro-surge": {"name": "Subidón de electrolitos", "does": "+50% de XP en cada entrenamiento durante las próximas 24 horas.", "effect": "+50% XP · 24 h", "blurb": "Azul eléctrico y burbujeante. Cada sesión de hoy cuenta más.", "drunk": "¡+50% de XP durante 24 horas!"}, "build-brew": {"name": "Brebaje de obra", "does": "Tus constructores trabajan 10 veces más rápido durante una hora: hasta 9 horas menos en cada trabajo en marcha.", "effect": "Constructores ×10 · 1 h", "blurb": "El secreto de los constructores. Un sorbo y los martillos vuelan.", "drunk": "¡Tus constructores vuelan!"}, "chest-charge": {"name": "Cargador de cofres", "does": "Tu próximo cofre de entrenamiento sale una rareza más alta.", "effect": "Próximo cofre +1 rareza", "blurb": "Violeta, tallada como una gema, vibrando. Lo próximo que ganes será mejor.", "drunk": "¡Tu próximo cofre está cargado!"}, "vo2-max": {"name": "VO2 Max", "does": "Tu próxima carrera en el estadio: tu equipo cuenta como su nivel máximo.", "effect": "Equipo máximo · 1 carrera", "blurb": "Carmesí y veloz. Llega con las carreras del estadio.", "drunk": "¡Listo para correr!"}};
Object.assign(es.chest, {"charged": "Cargado", "bottle": "Botella", "bottles": "Botellas", "bottlesWhere": "en tu inventario"});
Object.assign(es.gear.err, {"bottle_none": "No tienes esa botella.", "bottle_active": "Esa botella todavía está activa."});
es.gear.fuel['electro-surge'] = {"name": "Subidón de electrolitos", "blurb": "Azul eléctrico y burbujeante. Cada sesión de hoy cuenta más."};
es.wardrobe.bikeFit = {"open": "Ajustar la bici", "title": "Ajuste de la bici", "bike": "Bici", "level": "Nivel {n}", "play": "Pedalear", "view": {"side": "Lado", "front": "Frente", "back": "Detrás", "game": "Juego", "hands": "Manos"}, "group": {"seat": "Asiento", "back": "Espalda y cabeza", "shoulders": "Hombros", "hands": "Manos", "wrists": "Muñecas", "grip": "Agarre", "feet": "Pies", "speed": "Velocidad", "bike": "Esta bici (nivel {n})"}, "key": {"seatF": "Adelante", "seatU": "Arriba", "lean": "Inclinación", "headUp": "Cabeza arriba", "shDown": "Abajo", "shFwd": "Adelante", "handF": "Adelante", "handU": "Arriba", "handW": "Más abiertas", "elbowOut": "Codos fuera", "elbowDown": "Codos abajo", "wristB": "Doblar", "wristT": "Girar", "wristS": "Lado", "grip": "Dedos", "thumb": "Pulgares", "footF": "Adelante", "footU": "Arriba", "toeU": "Puntas abajo", "kneeOut": "Rodillas fuera", "rpm": "Pedaleo", "x": "Derecha", "y": "Arriba", "z": "Adelante", "s": "Tamaño"}, "bikeNote": "Solo si esta bici queda un poco desplazada. La postura de arriba vale para todas las bicis.", "reset": "Restablecer este cuerpo y bici", "copy": "Copiar ajuste", "copied": "Ajuste copiado: pégaselo a Claude", "note": "El ajuste se guarda en este teléfono. Cópialo y pégaselo a Claude para que sea igual para todos."};
Object.assign(es.cp.item, {"pool": "Piscina", "hot-tub": "Jacuzzi", "massage-gun": "Estación de pistola de masaje", "boots": "Botas de compresión", "sauna": "Sauna de infrarrojos", "float-pod": "Cápsula de flotación", "contrast-plunge": "Baño frío y caliente", "hydro-treadmill": "Cinta subacuática", "cryo": "Cámara de crioterapia", "hyperbaric": "Cámara hiperbárica", "antigrav-treadmill": "Cinta antigravedad", "cone-stack": "Pila de conos", "agility-ladder": "Escalera de agilidad", "kickboards": "Tablas de natación", "hydration-table": "Mesa de hidratación", "hurdles": "Vallas", "start-blocks": "Tacos de salida", "pool-start-block": "Poyete de salida", "buoy-bin": "Cubo de pull buoys", "shoe-wall": "Muro de zapatillas", "towel-cart": "Carrito de toallas", "pool-bench": "Banco de piscina", "fins-rack": "Estante de aletas", "pool-shower": "Ducha de piscina", "diving-board": "Trampolín", "pool-pace-clock": "Reloj de ritmo de piscina", "watch-dock": "Base de relojes", "run-pace-clock": "Reloj de ritmo de carrera", "finish-arch": "Arco de meta", "water-fountain": "Fuente de agua", "podium": "Podio de ganadores", "legend-statue": "Estatua del corredor"});
Object.assign(es.cp.item, {"club-half-wall": "Media pared", "club-half-wall-corner": "Esquina de media pared", "club-arch-wall": "Pared con arco", "club-doorway-wall": "Pared con puerta", "club-pillar": "Columna", "club-bookcase-divider": "Estantería divisoria", "club-planter-divider": "Jardinera divisoria", "club-folding-screen": "Biombo", "club-rope-posts": "Postes con cordón", "club-dais": "Tarima"});
es.testLevels = {"badge": "Nv", "title": "Probar niveles", "short": "Niveles", "note": "Solo en este teléfono, para probar: elige el nivel de la base y el de cada objeto. Todos los objetos con niveles están en tu almacén para colocarlos.", "base": "Base", "platform": "Tema de la plataforma", "group": {"core": "Básicos", "machine": "Máquinas de recuperación", "decor": "Decoración (una versión)"}, "unlocks": "se desbloquea en {n}", "up": "Subir nivel", "down": "Bajar nivel", "reset": "Volver a los niveles reales"};
es.kit = {"title": "Tienda de equipación", "turns": "Nueva equipación en", "section": {"cycling": "Ciclismo", "running": "Carrera", "gym": "Gimnasio", "swimming": "Natación", "casual": "Casual"}, "sectionLabel": "Sección", "buyAria": "Comprar {name} por {n} monedas", "bought": "{name} es tuyo. Póntelo en el vestuario.", "wear": "Ponértelo", "note": "Solo estética: la equipación nunca cambia una puntuación ni tu XP.", "ownedNote": "Es tuyo: póntelo en el vestuario.", "classic": "Equipación clásica", "tryAria": "Probarte {name}"};
es.gear.err["not_today"] = "Esa equipación ya no está en la estantería: cambió a medianoche (UTC).";
es.gear.err["shop_only"] = "Ese conjunto solo se vende en la tienda de equipación.";
es.siege = {"title": "Asedio del fin de semana", "warTitle": "Guerra de clubes", "modes": "Tablero", "modeSiege": "Asedio", "modeWar": "Guerra de clubes", "you": "Tú", "yourTurn": "Tu turno", "movesLeft": "Te quedan {n} movimientos", "moves": "Movimientos", "access": "Terreno que puedes pisar", "terrainOf": {"swim": "Agua: has nadado en las últimas 48 h", "bike": "Colinas: has rodado en las últimas 48 h", "run": "Carreteras: has corrido en las últimas 48 h"}, "move": "Mover", "hit": "Golpear al jefe", "hitFort": "Golpear su fuerte", "practice": "Tablero de práctica: se queda en este móvil y no da nada. El tablero real del club llegará con el servidor.", "real": "Tus movimientos y terreno salen de tus {n} entrenos de Strava de este fin de semana. El tablero es de práctica por ahora.", "how": "Cómo funciona el tablero", "rule1": "Cada 20 minutos en movimiento te dan un movimiento, hasta 6 al día. Cada casilla cuesta uno.", "rule2": "El agua, las colinas y las carreteras solo se abren si nadaste, rodaste o corriste en las últimas 48 horas.", "rule3": "Los km ponderados de tu entreno son tu golpe: 1 km nadando = 3 km corriendo = 9 km en bici.", "rule4": "Las bonificaciones (estar cerca, el deporte débil del jefe, rebufos, triángulos de relevo, avituallamientos, hora del club) suman como mucho +60%.", "rule5": "Cada noche el jefe golpea las casillas rojas: quien esté allí cuenta la mitad en su próximo entreno.", "rule6": "A media vida el jefe levanta un escudo; su deporte débil lo rompe. El último 10% solo cae desde el anillo de la arena.", "war1": "De lunes a jueves, tu club contra otro del mismo tamaño y ritmo.", "war2": "Mantén banderas en la fila central: +8% cada una a cada golpe.", "war3": "No puedes atravesar a sus atletas. Solo puedes empujar a uno si tus últimas 24 horas pesaron más.", "war4": "Los atletas en tus dos filas de casa defienden tu fuerte: 5% cada uno, 30% como mucho.", "war5": "Solo ves dos casillas alrededor de tus atletas.", "weakTo": "Débil a {sport}", "noWeak": "Sin deporte débil", "sport": {"swim": "natación", "bike": "ciclismo", "run": "carrera"}, "stance": "Hoy le gusta {terrain}", "terrain": {"grass": "Césped", "road": "Carretera", "hill": "Colina", "water": "Agua", "aid": "Avituallamiento", "arena": "Arena", "camp": "Campamento", "flag": "Bandera", "fort": "Fuerte"}, "needs": {"swim": "necesita nadar", "bike": "necesita rodar", "run": "necesita correr"}, "strikes": "El jefe golpea {n} casillas en", "theirFort": "Su fuerte", "ourFort": "Nuestro fuerte", "flagsHeld": "Banderas: {n}", "defence": "su defensa {n}%", "bonus": {"depth": "Cerca", "weakness": "Punto débil", "stance": "Postura", "draft": "Rebufo", "relay": "Relevo", "aid": "Avituallamiento", "clubHour": "Hora del club", "breakaway": "Escapada", "flag": "Banderas"}, "noBonus": "Sin bonificación aquí. Acércate al jefe o ponte junto a un compañero.", "capAria": "Bonificación {n}% del 60% máximo", "capped": "al máximo", "yourHit": "Tu último entreno de {sport}, {km} km, golpea por {dmg}", "onAid": "en el avituallamiento: la mitad", "noMoves": "No te quedan movimientos. Entrena para ganar más: uno cada 20 minutos.", "reachSay": "{n} casillas a tu alcance. Toca una para ir.", "cantPush": "Las últimas 24 horas de {name} pesaron más: no puedes empujarle.", "movedSay": "Ahora en {terrain}. Te quedan {n} movimientos.", "onStrike": "Cuidado: el jefe golpea esta casilla esta noche.", "fortDown": "¡Su fuerte ha caído!", "bossDown": "¡El jefe ha caído!", "live": "El tablero real de tu club: {n} entrenos nuevos para golpear.", "off": {"signedOut": "Inicia sesión y únete a un club para jugar de verdad.", "noClub": "Únete a un club para jugar de verdad.", "closed": "El tablero real abre en su ventana (Asedio vie-dom, Guerra de clubes lun-jue, UTC).", "waiting": "Esperando a otro club para esta semana.", "server": "No se pudo conectar con el tablero del club."}, "err": {"no_moves": "Sin movimientos: entrena para ganar más (uno cada 20 minutos).", "unreachable": "No puedes llegar ahí: revisa tus movimientos y el terreno.", "cant_push": "Las últimas 24 horas de {name} pesan más que las tuyas: no puedes empujarle.", "push_blocked": "No hay dónde empujarle.", "not_next": "Solo puedes empujar a quien está justo a tu lado.", "no_foe": "Aún no hay otro club en el tablero.", "used": "Ese entreno ya ha golpeado.", "no_workout": "No hay entreno nuevo: tu próximo entreno de Strava es tu próximo golpe.", "down": "Ya ha caído.", "closed": "El tablero está cerrado hasta su próxima ventana.", "no_piece": "Abre el tablero otra vez para colocar a tu atleta.", "auth": "Inicia sesión para jugar.", "server": "No se pudo conectar con el tablero del club. Inténtalo de nuevo."}, "mvpYou": "MVP: tú, el último golpe", "reset": "Reiniciar tablero de práctica (testers)", "hitSay": "Golpe de {dmg}. Quedan {hp} de {max}.", "ringOnly": "El último 10% solo cae desde el anillo de la arena, junto al jefe.", "shieldUp": "Escudo arriba: ahora solo el deporte débil del jefe golpea entero.", "mateInfo": "{name}: {km} km de {sport}, hace {h} h", "foeInfo": "{name} (rival): {km} km de {sport}, hace {h} h", "enter": "Asedio del fin de semana", "enterWar": "Guerra de clubes", "enterNote": "El tablero de casillas de tu club: venced al jefe juntos o enfrentaos a otro club."};
es.siege.multAria = "Cada km golpea ×{x}";
es.siege.noBonusWar = "Sin bonificación aquí. Ocupa una bandera de la fila central o ponte detrás de un compañero.";
// el lobby del Asedio y la charla del jefe la primera vez
es.siege.off.notStarted = "El líder del club o un colíder empieza esta pelea.";
es.siege.err.not_leader = "Solo el líder del club o un colíder puede empezar una pelea.";
es.siege.lobby = {
  title: "Peleas de club", pve: "Asedio del fin de semana", pvp: "Guerra de clubes", pveTag: "PvE · vie–dom", pvpTag: "PvP · lun–jue",
  pveNote: "Todo el club contra {name}. Cada entreno es un golpe.", pvpNote: "Tu club contra otro: toma su fuerte, aguanta las banderas.",
  live: "En juego · acaba en {t}", opens: "Abre en {t}", foe: "Contra {club}",
  enter: "Entrar", start: "Empezar la pelea", find: "Buscar un club", practice: "Tablero de práctica", starting: "Empezando…",
  leaderOnly: "Solo tu líder o un colíder puede empezarla.", waitLeader: "Esperando a que tu líder la empiece.",
  noClub: "Únete a un club para pelear de verdad. Puedes probar el tablero de práctica.", signedOut: "Inicia sesión y únete a un club para pelear de verdad. Puedes probar el tablero de práctica.",
  demo: "Esto es la demo: solo el tablero de práctica.", server: "No se pudo contactar con tu club. El tablero de práctica sí funciona.",
  waitingFoe: "Buscando un club al que enfrentarse…",
  info: "¿Qué es esto?",
};
es.siege.intro = {
  replay: "Escuchar al jefe otra vez", next: "Siguiente", go: "¡Vamos!", skip: "Saltar",
  sport: { triathlon: "triatleta", running: "corredor", cycling: "ciclista", swimming: "nadador", hybrid: "atleta híbrido" },
  l1: "Soy {name}. {Sport}, y lo mejor contra lo que correrá tu club.",
  l2: "Este fin de semana todo tu club va a por mí. Acércate, si te atreves.",
};

// the base's loading screen (diorama-view.js) and the note after a start that crashed (boot-guard.js)
es.boot = {
  loading: 'Construyendo tu base…',
  lite: 'Tu última visita se cerró sola, así que tu base carga en modo ligero unos días.',
};

// the base's walls (item-levels.js 'wall')
Object.assign(es.cp.item, {"base-wall": "Muro de bloques", "base-wall-corner": "Esquina de muro", "base-pillar": "Poste de muro", "base-gate": "Portal", "base-fence": "Valla metálica", "base-hedge": "Seto de neumáticos", "base-low-kerb": "Bordillo de pista", "base-banner-wall": "Muro con pancarta"});
es.testLevels.group.wall = "Muros";
// 5 dic: la ficha de golpes, corta para ir junto a la de terreno; la ventana de la i del lobby, una ficha por regla
es.siege.strikesShort = "{n} golpes en";
es.siege.tiles = {
  moves: { t: "Movimientos", d: "Cada 20 minutos en movimiento es un movimiento, hasta 6 al día." },
  terrain: { t: "Terreno", d: "Agua, colinas y carreteras se abren si nadaste, rodaste o corriste en las últimas 48 h." },
  hit: { t: "Tu golpe", d: "Cada km que entrenas golpea:" },
  bonus: { t: "Bonus", d: "Ponte cerca, usa su deporte débil, rebufo o relevo: hasta +60%." },
  strike: { t: "Golpes de noche", d: "Las casillas rojas reciben un golpe cada noche. Una pieza allí cuenta la mitad." },
  shield: { t: "Escudo", d: "A media vida levanta un escudo. Solo su deporte débil lo rompe." },
  when: { t: "Lun–Jue", d: "Tu club contra otro del mismo tamaño y ritmo." },
  flags: { t: "Banderas", d: "Controla banderas en la fila central: +8% a cada golpe, por bandera." },
  push: { t: "Empujar", d: "Empuja a un atleta solo si tus últimas 24 h pesaron más." },
  defend: { t: "Defender", d: "Tus dos filas de casa protegen el fuerte: 5% cada una, 30% como mucho." },
  fog: { t: "Niebla", d: "Solo ves dos casillas alrededor de tus atletas." },
};
// the drops economy (siege-cards.js, docs/SIEGE-DROPS.md)
es.siege.rule1 = "Cada 20 minutos en movimiento ganas una gota, 6 como mucho por entreno, y se acumulan. Un hexágono cuesta una; las cartas y los especiales de la tienda, más.";
es.siege.war3 = "No puedes atravesar a sus atletas. Para empujar a uno, apuesta gotas: tiene 8 horas para apostar las suyas y gana la apuesta más alta.";
es.siege.noMoves = "No te quedan gotas. Entrena para ganar más: una cada 20 minutos.";
es.siege.mateInfo = "{name}: {sport}, hace {h} h";
es.siege.foeInfo = "{name} (rival): {sport}, hace {h} h";
es.siege.movedSay = "Ahora en {terrain}. Te quedan {n} gotas.";
es.siege.hitShort = "Golpe";
es.siege.dropsLeft = "{n} gotas";
es.siege.tiles.moves = { t: "Gotas", d: "Cada 20 minutos en movimiento es una gota, 6 como mucho por entreno. Pagan hexágonos y cartas." };
es.siege.tiles.push = { t: "Apuesta", d: "Apuesta gotas para empujar a un rival. Tiene 8 h para apostar las suyas." };
Object.assign(es.siege.err, {
  no_card: "Esa carta no está en esta batalla.",
  not_in_hand: "Esa carta ya no está en tu mano.",
  no_drops: "No tienes gotas suficientes: entrena para ganar más (una cada 20 minutos).",
  no_target: "Ahí no se puede jugar.",
  once_a_day: "Una vez al día: vuelve mañana.",
  shielded: "{name} tiene escudo.",
  wager_open: "Ya hay una apuesta abierta.",
  no_wager: "Esa apuesta ya terminó.",
  too_late: "Demasiado tarde: pasaron las 8 horas.",
  wager: "Ahora empujar es apostar: toca al rival para apostar gotas.",
});
es.siege.cards = {
  hand: "Tus cartas", next: "Siguiente carta: {name}", nextShort: "Sig.", aria: "{name}, {n} gotas",
  tapAgain: "Tócala otra vez para jugarla.", short: "Te faltan {n} gotas.", noTarget: "Ahora no hay dónde jugarla.",
  pick: { mate: "Toca a un compañero.", hex: "Toca un hexágono iluminado.", foe: "Toca a un rival a tu lado." },
  free: "{n} hexágonos gratis", banked: "+{n} guardado", atGuard: "apuntando a un guardia",
  bankedSay: "{n} guardado para tu próximo golpe: su último 10% solo cae desde el anillo.",
  targetBoss: "Apuntando al jefe.", targetGuard: "Apuntando a un guardia ({n} PV). Lo que no necesite pasa al jefe.",
  guardDown: "¡Guardia roto!",
  sprint: { t: "Sprint", d: "Tu próximo movimiento avanza 2 hexágonos por 1 gota.", done: "Sprint listo: tu próximo movimiento es más barato." },
  shield: { t: "Escudo", d: "Asedio: el golpe de esta noche no le da. Guerra de clubes: nadie puede empujarle en 24 h.", done: "{name} tiene escudo." },
  rally: { t: "Arenga", d: "Los compañeros a 2 hexágonos golpean un 10% más la próxima vez.", done: "¡Arenga! Tus compañeros cercanos golpean más fuerte." },
  baton: { t: "Relevo", d: "Da 2 de tus gotas a un compañero.", done: "Relevo pasado a {name}." },
  "aid-drop": { t: "Avituallamiento", d: "Un avituallamiento en un hexágono vacío hasta medianoche.", done: "Avituallamiento colocado." },
  "weak-spot": { t: "Punto débil", d: "Tu próximo golpe cuenta como el deporte débil del jefe.", done: "Punto débil: tu próximo golpe cuenta como su deporte débil." },
  "draft-line": { t: "Fila a rueda", d: "Hoy el bonus de rueda es doble para la fila detrás de ti.", done: "Fila a rueda lista para hoy." },
  "second-wind": { t: "Segundo aire", d: "Recupera 2 gotas, una vez al día. Gratis.", done: "Segundo aire: 2 gotas de vuelta." },
  "ring-entry": { t: "Al anillo", d: "A un hexágono libre de la arena a 2 o menos, por cualquier terreno.", done: "¡Al anillo!" },
  "fort-wall": { t: "Muralla", d: "Tu fuerte recibe un 20% menos de sus próximos 3 golpes.", done: "Muralla arriba: sus próximos 3 golpes serán más flojos." },
  scout: { t: "Explorar", d: "Ves 3 hexágonos a tu alrededor hasta medianoche.", done: "Explorando hasta medianoche." },
  shove: { t: "Empujón", d: "Empuja a un rival a tu lado, sin apuesta.", done: "¡Has empujado a {name}!" },
  "flag-grab": { t: "Robar bandera", d: "A una bandera a tu lado por cualquier terreno. Quien la tenga, atrás.", done: "¡Bandera robada!" },
};
es.siege.cards.demo = {
  sprint: ["Juega Sprint sobre ti.", "Tu próximo movimiento cubre 2 casillas por 1 gota."],
  shield: ["Arrastra Escudo a un compañero.", "El golpe de esta noche rebota en él."],
  rally: ["Juega Arenga: se iluminan los compañeros a 2 casillas.", "Su próximo golpe es un 10% más fuerte."],
  baton: ["Arrastra Relevo a un compañero.", "2 de tus gotas pasan a él."],
  "aid-drop": ["Pon un avituallamiento en una casilla libre.", "Está ahí para tu club hasta medianoche."],
  "weak-spot": ["Juega Punto débil sobre ti.", "Tu próximo golpe cuenta como el deporte débil del jefe."],
  "draft-line": ["Juega Línea de rebufo delante.", "La fila detrás de ti golpea con rebufo doble hoy."],
  "second-wind": ["Juega Segundo aire (gratis, una vez al día).", "Recuperas 2 gotas."],
  "ring-entry": ["Juega Entrada al ring: se ilumina una casilla libre del ring a 2.", "Salta directo, sobre agua y colinas."],
  "fort-wall": ["Pon un muro en tu fuerte.", "Sus próximos 3 golpes quitan un 20% menos."],
  scout: ["Juega Explorar sobre ti.", "La niebla se levanta 3 casillas a tu alrededor hasta medianoche."],
  shove: ["Arrastra Empujón a un rival a tu lado.", "Retrocede una casilla, sin apuesta."],
  "flag-grab": ["Arrastra Tomar bandera a una bandera a tu lado.", "Es tuya; quien la tenía retrocede."],
};
es.siege.cards.view = {
  cost: "Coste", drops: "{n} gotas", on: "Se juega en", game: "Modo", play: "Jugar",
  target: { none: "Tú", mate: "Un compañero", hex: "Una casilla", foe: "Un rival a tu lado" },
  siege: "Asedio", war: "Guerra de clubes", both: "Asedio y Guerra de clubes",
  dragBoard: "Arrástrala al tablero para jugarla.", dragHex: "Arrástrala a una casilla iluminada para jugarla.",
  dropBoard: "Suéltala sobre el tablero.", dropHex: "Suéltala sobre una casilla iluminada.",
};
es.siege.specials = {
  overdrive: { t: "Turbo", d: "Tu próximo golpe ×1,5, por encima del tope del +60%.", done: "Turbo: tu próximo golpe ×1,5." },
  "guard-breaker": { t: "Rompeguardias", d: "Rompe al guardia con menos PV.", done: "¡Un guardia cae!" },
  "storm-call": { t: "Tormenta", d: "Esta noche los golpes del jefe no dan a nadie del club.", done: "Tormenta: esta noche sus golpes fallan." },
  "siege-tower": { t: "Torre de asedio", d: "Tu próximo golpe ignora su defensa y su muralla.", done: "Torre de asedio lista." },
  "double-time": { t: "Paso doble", d: "Tus próximos 3 hexágonos no cuestan nada.", done: "Paso doble: 3 hexágonos gratis." },
};
es.siege.shop = { title: "Tienda de batalla", note: "Dos especiales solo para esta batalla. Cuestan más y pegan más fuerte.", buy: "Comprar {name} por {n} gotas" };
es.siege.wager = {
  title: "¿Empujar a {name}?", note: "Apuesta gotas. {name} tiene {h} horas para apostar las suyas: la apuesta más alta pasa, el empate se queda y los dos pagan lo apostado.",
  lock: "Apostar", less: "Menos", more: "Más", sent: "Sellada. {name} tiene {h} horas para responder.",
  through: "Apostaste {a}, apostó {b}: ¡has empujado a {name}!", held: "Apostaste {a}, apostó {b}: {name} aguantó.",
  inTitle: "{name} quiere empujarte", inNote: "Apuesta gotas para mantener tu hexágono: más que las suyas y te quedas. Quedan {h}. Con 0 le dejas pasar.",
  inPill: "{name} quiere empujarte · {h}", answer: "Responder", youHeld: "¡Has aguantado a {name}!", youLost: "{name} te ha empujado.", someone: "Un rival",
};
es.siege.replay = {
  pill: "{n} jugadas nuevas en el tablero", play: "Ver", theirs: "rival",
  move: "{name} se movió", card: "{name} jugó {card}", buy: "{name} compró {card}", hit: "{name} golpeó por {dmg}",
  wager: "{name} hizo una apuesta", through: "La apuesta de {name} pasó", held: "La apuesta de {name} fue frenada",
};
// Strava: no km, no other player's sport or time (docs/STRAVA-AUDIT.md)
es.siege.yourHitNoKm = "Tu último {sport} golpea por {dmg}";
es.siege.mateTap = "{name}, de tu club";
es.siege.foeTap = "{name}, del club rival";
es.club.pctOf = "{n}% de {of} h";
es.club.relayPct = "{n}% de {of} km";
es.pg.onStrava = "Tus entrenamientos, distancias y tiempos están en Strava. Aquí se convierten en XP, gotas y monedas.";
es.pg.viewOnStrava = "Ver en Strava";
es.pg.questXpShort = "XP de misiones";
es.pp.sportLv = { swim: "Nivel natación", bike: "Nivel bici", run: "Nivel carrera", gym: "Nivel gym" };
es.ui.wd = { kcal: "Energía", base: "Base", gear: "Material", fuel: "Nutrición", plan: "previsto {v}", stravaBonus: "Strava +10%" };
es.club.cr = {
  trophies: "Trofeos del club", place: "Puesto del club", placeOf: "#{n} de {of}", members: "Miembros", membersOf: "{n}/{max}",
  enter: "Sala del club", enterAria: "Entrar en la sala del club", leave: "Salir",
  role: { owner: "Líder", member: "Miembro" }, you: "Tú",
  rankAria: "{name}, {role}: {tier}, {n} trofeos", trophiesN: "{n} trofeos",
  note: "Los trofeos se ganan en los duelos 1v1 de Ranked, en el estadio. Los del club son la suma de los de sus miembros.",
};

// la guía de inicio (js/app/guide-view.js, js/core/guide.js)
es.guide = {
  skip: "Saltar", gotIt: "Entendido", unlocked: "Nuevo: ¡{name} ya está abierto!",
  next: { btn: "Siguiente", level: "Lo próximo: {name} al nivel {n}", workouts: "Lo próximo: {name} tras tu primer entreno",
    club: "Lo próximo: {name} cuando estés en un club", siege: "Lo próximo: {name} tras tu primer tablero de Asedio" },
  locked: { level: "{name} se abre al nivel {n}. Estás en el nivel {level}: ¡sigue entrenando!", workouts: "{name} se abre tras tu primer entreno.",
    club: "{name} se abre cuando estés en un club. Busca uno en el Chat.", siege: "{name} se abre tras tu primer tablero de Asedio." },
  settings: { title: "Consejos del entrenador", replay: "Ver otra vez los consejos del entrenador", done: "El entrenador te explicará cada parte otra vez la próxima vez que la abras." },
  journal: { name: "Tu Diario", lines: [
    "¡Bienvenido! Soy tu entrenador. Este es tu Diario: arriba está la sesión de hoy.",
    "Los cuadrados son tu semana. La banderita bajo cada día muestra el deporte que te toca.",
    "Entrena y regístralo o sincroniza Strava. Cada entreno da XP, y al subir de nivel se abren nuevas partes del juego.",
  ] },
  chests: { name: "Cofres", lines: [
    "¡Tu primer entreno está dentro! Cada entreno da XP y un cofre de recompensa.",
    "Abre cofres para conseguir monedas, equipo y botellas. Los esfuerzos más grandes dan mejores cofres.",
    "El nivel 2 abre tu base. ¡Sigue así!",
  ] },
  base: { name: "Tu base", lines: [
    "Esta es tu base. Crece a medida que entrenas.",
    "Contrata constructores y mejora tus salas con las monedas de los cofres.",
    "La pestaña Batalla se abre al nivel 3 con duelos 1v1. El Asedio se abre cuando estés en un club.",
  ] },
  shop: { name: "La tienda", lines: [
    "La tienda está abierta: equipo, conjuntos y accesorios para tu atleta.",
    "Pruébatelo en el vestuario. Lo que llevas se ve en todas partes: en tu base, en el Asedio y en Ranked.",
  ] },
  clubs: { name: "Chat y clubes", lines: [
    "El chat y los clubes están abiertos. ¡Se entrena mejor con amigos!",
    "Únete a un club o crea uno en la pestaña Club. Tu club se enfrenta a los jefes en equipo.",
    "Cuando estés en un club, el Asedio se abre en la pestaña Batalla.",
  ] },
  siege: { name: "El Asedio", lines: [
    "El Asedio: tu club contra el jefe de la semana.",
    "Entrena, acércate y golpea. Entra y te lo enseño con un vídeo corto.",
  ] },
  war: { name: "Guerra de clubes", lines: [
    "Guerra de clubes: tu club contra otro club.",
    "Entrena, acércate, toma las banderas y golpea su fuerte. El vídeo corto te lo enseña.",
  ] },
  ranked: { name: "Ranked", lines: [
    "Esto es Batalla. 1v1 es tú contra un atleta de tu categoría.",
    "Acepta un duelo y entrena para ganarlo. Si ganas te llevas trofeos, y los trofeos te suben de categoría.",
    "Tus trofeos también cuentan para tu club, en el tablón del club.",
  ] },
};
es.siege.hitSport = { swim: 'Nadar', bike: 'Bici', run: 'Correr' };
// walls edited where they stand (wall-edit.js), and the statue that is the base's hall
Object.assign(es.walls, {"addAria": "Muro nuevo: {style}", "how": "Elige un estilo para añadir un muro y tira de sus flechas para construir.", "name": "Muro", "nameN": "{n} muros", "hint": "Arrastra una flecha para construir, o el muro para moverlo", "hintRow": "Arrastra la fila para moverla", "hintFull": "Ya tienes todos tus muros. Arrastra este para moverlo", "row": "Elegir fila", "style1": "Estilo", "remove": "Quitar", "noRow": "Aún no hay muros al lado de este", "noRoom": "No hay sitio libre para un muro aquí", "editOpen": "Editar tu base", "edit": "Editar"});
es.cp.item['hall-statue'] = 'Estatua del campeón';
// buscar club, quién puede entrar, solicitudes, ascender y expulsar (0056_club_door.sql)
Object.assign(es.club, {
  pitch: "Un club es un equipo de hasta {n} con su propia sala y chat. Los trofeos de Ranked de todos suman para el club.",
  noneFound: "No hay ningún club con ese nombre. Podrías crearlo.",
  notifRequest: "{name} quiere entrar en {club}", notifJoined: "¡Ya estás en {club}!",
  f: { search: "Buscar clubes por nombre", all: "Todos los clubes", n: { one: "{n} club", other: "{n} clubes" }, loading: "Buscando clubes…", none: "Aún no hay clubes. ¡Crea el primero!",
    ask: "Pedir", asked: "Pedido", full: "Lleno", private: "Con invitación", yours: "Tu club", door: { open: "Abierto", request: "Con solicitud" },
    joinAria: "Entrar en {name}", askAria: "Pedir entrar en {name}", cancelAria: "Retirar tu solicitud a {name}", sent: "Enviado. Responderán los líderes de {name}." },
  door: { title: "Quién puede entrar", open: "Cualquiera", request: "Con solicitud", private: "Con invitación",
    openNote: "Abierto: cualquiera entra al momento.", requestNote: "La gente pide entrar. El líder o un colíder responde en el chat del club.", privateNote: "Solo con invitación: nadie puede pedir entrar." },
  req: { title: "Quiere entrar", accept: "Aceptar", decline: "Rechazar", accepted: "¡Ya está dentro!", declined: "Solicitud rechazada.", gone: "Esa solicitud ya no está abierta." },
  m: { promote: "Hacer colíder", demote: "Hacer miembro", lead: "Ceder el liderazgo", remove: "Expulsar del club",
    leadSure: "¿Hacer líder a {name}? Tú pasas a colíder.", removeSure: "¿Expulsar a {name} del club?",
    done: { co_leader: "{name} ahora es colíder.", member: "{name} ahora es miembro.", owner: "{name} ahora lidera el club.", remove: "{name} ya no está en el club." } },
});
es.club.cr.role.co_leader = "Colíder";
Object.assign(es.club.err, { gone: "Ese club ha cerrado.", private: "Ese club es solo con invitación.", too_many: "Ya has pedido entrar en 5 clubes. Espera una respuesta.", asked: "Ya se lo has pedido hoy. Prueba mañana.",
  not_leader: "Solo los líderes del club pueden hacerlo.", bad_role: "Eso no se puede cambiar.", not_in_club: "Ya no está en el club.", privacy: "Elige quién puede entrar." });
// Buscar rival (0057_ranked_match.sql)
es.ranked.m = {
  title: "Buscar rival", sub: "Alguien de tu nivel, un duelo sorpresa, 48 horas.", search: "Buscar", stop: "Dejar de buscar",
  looking: { run: "Buscando un corredor de tu nivel…", bike: "Buscando un ciclista de tu nivel…", swim: "Buscando un nadador de tu nivel…" },
  lookingNote: "Puedes salir de esta pantalla. La búsqueda sigue 24 horas desde la última vez que abriste la app.",
  found: "¡Duelo encontrado!", notif: "Duelo encontrado: tú contra {name}", locked: "Sorteado por Buscar rival: no se puede dejar.",
  how: "Buscar rival te busca un rival de tu deporte. Gana quien haga más XP. Empieza a medianoche UTC y dura 48 horas. Sin monedas y sin echarse atrás.",
};
es.chx.err.matched = "Este duelo lo sorteó Buscar rival. No se puede dejar.";
// el marcador de Ranks
Object.assign(es.lb, { prizeShort: "1.er puesto: 20 % en MOSKE", col: { name: "Atleta", level: "Niv" }, lv: "Niv {n}", ahead: "Justo delante", behind: "Te persigue" });

// the game's settings (game-settings.js)
es.gameSet = { username: "Nombre de usuario",
  title: "Ajustes del juego", hint: "Sonido", soundH: "Sonido", feelH: "Sensación", moreH: "Más", volume: "Volumen: {name}",
  music: "Música", musicNote: "En la villa, el puesto de geles y la cafetería", sfx: "Efectos de sonido", sfxNote: "Mover cosas, cofres, premios",
  rest: "Descanso", restNote: "Los pitidos al acabar el descanso", haptics: "Vibración", hapticsNote: "En este móvil",
  motion: "Reducir movimiento", motionNote: "Menos cosas moviéndose en pantalla",
};

// cómo se juega al tablero: los cuatro pasos de la peliculita (card-demo.js PLAY) y las pistas del primer turno
es.siege.play = {
  siegeSteps: ["Entrena", "Gasta", "Acércate", "Golpea"],
  siege: ["Entrena. Cada 20 minutos ganas una gota.", "Las gotas compran pasos y cartas.", "Cuanto más cerca estés, más fuerte golpeas.", "Y golpea: tu entreno es el daño. Venced juntos al jefe."],
  warSteps: ["Entrena", "Acércate", "Banderas", "Golpea"],
  war: ["Entrena. Cada 20 minutos ganas una gota.", "Gasta gotas para acercarte: la niebla se va y golpeas más fuerte.", "Ponte en una bandera: todo tu club golpea un 8% más.", "Y golpea: tu entreno es el daño. Derribad su fuerte."],
  more: "Trucos y detalles", go: "¡A jugar!",
};
es.siege.coach = { move: "Toca Mover para acercarte.", hex: "Toca un hexágono. Su número son las gotas.", hit: "Ahora toca Golpe: lanza tu entreno.", train: "Ve a entrenar: tu próximo entreno te da gotas y un golpe." };
es.siege.war2 = "Cada fila más cerca de su fuerte suma un 5% a tu golpe. Cada bandera de la fila central suma un 8% a los golpes de todo el club.";

// privacy, consent, support (js/app/privacy-view.js)
es.privacy = {
  "title": "Privacidad y ayuda",
  "policy": "Política de privacidad",
  "cancel": "Cancelar",
  "faded": "Los detalles de este entreno están en Strava. Se ven aquí con Strava conectado y con conexión.",
  "c": {
    "title": "Antes de conectar Strava",
    "what": "Qué leemos",
    "whatD": "Tus actividades, también las privadas: deporte, fecha, tiempo, distancia, desnivel, ritmo, pulso, potencia y tiempos en segmentos. Nunca el mapa de tu ruta ni tu contraseña.",
    "how": "Cómo",
    "howD": "Por la conexión oficial de Strava, al terminar una actividad y al sincronizar. Nunca publicamos ni cambiamos nada en Strava.",
    "who": "Quién lo ve",
    "whoD": "Solo tú ves tus actividades. Los demás ven números del juego: XP, niveles, trofeos y daño. Nunca va a una IA.",
    "keep": "Cuánto tiempo",
    "keepD": "Guardamos los detalles 7 días como máximo. Después solo queda lo que el entreno ganó en el juego, con su día y su deporte.",
    "stop": "Parar y borrar",
    "stopD": "Desconecta en Ajustes cuando quieras. Tus datos de Strava se borran al momento y la app te lo confirma. Borrar tu cuenta borra también tu progreso.",
    "agree": "Acepto que Sprint Ville lea mis actividades de Strava de esta forma."
  },
  "d": {
    "title": "¿Desconectar Strava?",
    "text": "Tus datos de Strava se borran de Sprint Ville para siempre. Tu XP, monedas, objetos y trofeos se quedan. Para borrarlos también, usa Borrar mi cuenta en Ajustes.",
    "done": "Tus datos de Strava se han borrado.",
    "doneD": "Hemos pedido a Strava que termine nuestro acceso. Tus entrenos siguen contando por lo que ganaron."
  },
  "s": {
    "title": "Contactar con ayuda",
    "topic": "Sobre",
    "body": "Tu mensaje",
    "reply": "Correo para la respuesta",
    "replyNote": "Solo lo usamos para responder a este mensaje. Déjalo vacío si no necesitas respuesta.",
    "signIn": "Inicia sesión para enviarnos un mensaje.",
    "send": "Enviar",
    "sent": "Enviado. Te responderemos.",
    "many": "Ya van 5 mensajes hoy. Prueba mañana.",
    "failed": "No se ha enviado. Revisa tu conexión y prueba otra vez.",
    "t": {
      "help": "Ayuda con la app",
      "bug": "Algo no funciona",
      "privacy": "Mis datos y privacidad",
      "other": "Otra cosa"
    }
  },
  "x": {
    "title": "Borrar mi cuenta",
    "text": "Esto borra tu cuenta para siempre: entrenos, XP, monedas, objetos, conjuntos, mensajes y tu sitio en el club. Las apuestas abiertas se devuelven. No se puede deshacer.",
    "word": "BORRAR",
    "type": "Escribe {word} para seguir",
    "go": "Borrar para siempre",
    "done": "Tu cuenta y todos sus datos se han borrado.",
    "failed": "No ha funcionado. No se ha borrado nada más. Prueba otra vez o contacta con ayuda."
  }
};
es.chx.tpl['xp-run'] = "Semana de carrera";
es.chx.tpl['xp-bike'] = "Finde en bici";
es.ranked.v = { title: "1v1", trophies: "Trofeos", openN: "{n} duelos", find: "Buscar rival", looking: "Buscando rival…", stop: "Parar", first: "Publica el primer duelo",
  waiting: "Esperando rival", tomorrow: "Empieza mañana", fight: "Pelear", live: "En juego", won: "Ganado", lost: "Perdido" };
Object.assign(es.ranked, { fastest: "{dist} más rápidos", wins: "El ganador se lleva", winsFree: "El ganador gana +{n} trofeos", half: "Puedes apostar hasta la mitad de tus monedas.", noneHere: "No hay duelos con esta apuesta.",
  stakes: { all: "Todas", free: "Gratis", low: "Apuesta baja", high: "Apuesta alta" },
  rule: { match: { t: "Buscar rival", d: "Un rival cerca de tu rango. 2 días." }, coins: { t: "O publica un duelo", d: "Los dos apuestan lo mismo. El ganador se lo lleva todo, menos un {fee}%." },
    trophies: { t: "Trofeos", d: "Ganar +{win}, perder −{loss}. No presentarse es perder." }, strava: { t: "Más km o 5 km más rápidos", d: "Con tus entrenos de Strava." } },
  fine: { board: "Solo ves duelos de tu rango. Tus primeros {n} duelos son en el tablón de Bronce.", limits: "{max} duelos a la vez, y el mismo rival una vez por semana.", caps: "Como mucho 25 km corriendo, 150 km en bici o 5 km nadando al día. Al aire libre o en piscina, sin cinta ni rodillo.", seen: "Tu rival ve tus km y tu tiempo redondeados." } });
es.ranked.f.stake = "Tu apuesta"; es.chx.kind.distance = "Más km"; es.ranked.m.how = "Un rival cerca de tu rango. 2 días.";
es.baseShop = { floor: "Suelo {name}", floorHow: "Es tuyo. Píntalo en Editar, luego Suelo.", build: "Listo para montar", decor: "Decoración de hoy", train: "Entrenar", recover: "Recuperar", stands: "Puestos", builders: "Obreros", locked: "Base Nv {n}", level: "Nivel",
  upgrade: "Mejorar", upgradeAria: "Mejorar {name}", inStash: "Está en tu inventario. Haz sitio en tu base para colocarlo." };
Object.assign(es.gear.err, { hall_low: "Mejora tu base primero.", not_owned: "Móntalo primero.", not_today: "Hoy no está en la tienda.", shop_only: "Eso solo se vende en su propia tienda." });
Object.assign(es.gear.tab, { base: "Esencial" });
es.clubRoom = { "sit": "Sentarse", "full": "Ya hay alguien sentado ahí.", "failed": "No se ha guardado. La sala del club vuelve a estar como estaba." };
// the Battle tab (js/app/battle-view.js), and the MOSKE clothes in the gear shop
es.nav.battle = 'Batalla';
es.battle = { duel: '1v1', war: 'PvP', siege: 'PvE' };
es.gear.tab.moske = 'MOSKE';
es.guide.ranked.name = 'Batallas 1v1';
// Eventos (js/app/events-view.js): la primera pestaña
es.nav.journal = 'Diario';
es.nav.aiPlan = 'Plan IA';
es.nav.aiPlanAria = 'Crear mi plan con IA';
es.main.aiPlan = 'Plan de entreno con IA';
es.ev = { events: 'Eventos', training: 'Diario', waiting: 'Hay un cofre esperando', signIn: 'Inicia sesión para apuntarte a una carrera.', none: 'La próxima carrera está en camino.', again: 'Reintentar',
  join: 'Apuntarme', handIn: 'Entregar mi carrera', better: 'Entregar una más rápida', leave: 'Salir de esta carrera', medal: 'Medalla', bib: 'Tu dorsal: {n}', testers: 'Solo testers',
  in: 'Empieza en {n} días', tomorrow: 'Empieza mañana', left: 'Quedan {n} días', last: 'Último día', ends: 'Termina mañana', late: 'Última oportunidad para entregar', over: 'Terminada',
  place: 'Puesto {n}', top: 'Top {n} %', shelf: 'Mis medallas', board: 'Resultados', all: 'Todos', club: 'Mi club', first: 'Todavía no ha terminado nadie.', you: 'Tú',
  fair: 'Tiempo justo', ran: 'Corriste', climb: 'Subida', hills: 'Recorrido', how: 'Cómo funciona', reading: 'Leyendo tu carrera…', hold: 'Estamos revisando tu carrera. Después tendrás tu puesto.', slower: 'Esta fue de {time}. Se queda tu carrera más rápida.',
  check: 'Carreras por revisar', ok: 'Vale', no: 'No vale', credit: 'Alturas: Mapzen Terrain Tiles en AWS, con datos de SRTM, USGS, Copernicus y otros.',
  rule: { 1: 'Corre {km} km al aire libre, donde quieras, cualquier día de la carrera. Grábalo con tu reloj o móvil.',
    2: 'Entrega el archivo: FIT, GPX o el zip en el que venía. En la web de Garmin Connect o Strava, abre la carrera y elige Exportar.',
    3: 'Puedes correr más: cuentan tus {km} km más rápidos. Las pausas cuentan como tiempo.',
    4: 'Las cuestas se compensan. Subir quita tiempo, bajar lo suma, y el tiempo justo decide tu puesto.',
    5: 'Tu meta puede estar como mucho {drop} m más baja que tu salida.',
    6: 'En los resultados salen tu nombre, tu tiempo y tu subida. Tu ruta nunca se guarda.' },
  err: { generic: 'No ha funcionado. Inténtalo otra vez.', offline: 'No tienes conexión. Inténtalo cuando tengas señal.', map: 'El mapa de alturas no responde. Inténtalo en un minuto.', file: 'No podemos leer ese archivo. Elige un FIT o GPX.', big: 'Ese archivo es demasiado grande.', sport: 'Ese archivo no es de una carrera a pie.',
    gps: 'Esa carrera no tiene ruta GPS, así que no puede contar.', short: 'Esa carrera es de solo {km} km.', downhill: 'Demasiada bajada: la meta está {drop} m más baja. El máximo es {max} m.', fast: 'Es más rápido que el récord del mundo, así que no puede contar.',
    day: 'Esa carrera no fue durante el evento.', taken: 'Otra persona ya entregó esta carrera.', tries: 'Ya van 20 intentos hoy. Prueba mañana.', soon: 'Esta carrera aún no ha empezado.', over: 'Esta carrera ha terminado.', gone: 'Esta carrera ya no está.' } };
Object.assign(es.guide.journal, { name: 'Diario', lines: [
  '¡Bienvenido! Soy tu entrenador. Este es tu Diario: registra aquí tus entrenos o sincroniza Strava.',
  'Toca Plan IA y te hago las semanas. En Eventos, arriba, hay carreras que corres donde vives.',
  'Cada entreno da XP, y al subir de nivel se abren nuevas partes del juego.' ] });
// the club race, Call the bluff (js/app/bluff-view.js): Battle, PvP
es.bl = { title: 'Pilla el farol', motto: 'Dilo.|Hazlo.|Pilla su farol.', how: 'Cómo funciona', you: 'Tú', someone: 'Atleta', club: 'Club', yourClub: 'Tu club', us: 'Tu club', them: 'Rivales', bosses: 'Jefes', hidden: 'Oculto en la niebla',
  gap: { up: 'Vais por delante', down: 'Para ponerte por delante', level: 'Empatados' }, part: 'Tu deporte', pts: '{n} pts', points: 'puntos', bonus: 'extra', sport: { swim: 'Nadar', bike: 'Bici', run: 'Correr' }, skip: 'Saltar', close: 'Cerrar',
  till: { call: '{t} para decirlo', race: 'Niebla en {t}', fog: 'Meta en {t}', count: 'Resultado en {t}', done: 'Próxima en {t}' },
  day: { call: 'Jueves', race: 'Viernes', fog: 'Domingo', count: 'Domingo', done: 'Domingo noche' },
  callIt: 'Di tu fin de semana', go: 'Dilo', called: 'Has dicho', secret: 'Secreto hasta el viernes.', change: 'Cambiarlo', in: 'Quién corre', or: 'o', less: 'Uno menos', more: 'Uno más',
  open: 'Abre tu caja', train: { swim: 'Nada para abrir tu caja.', bike: 'Sal en bici para abrir tu caja.', run: 'Corre para abrir tu caja.' }, pick: 'Elige uno', nobody: 'No hay a quién dárselo.',
  item: { banana: 'Plátano', gel: 'Gel' }, what: { banana: 'Para un rival que crees que fallará.', gel: 'Para alguien de tu club que crees que cumplirá.' },
  who: { banana: '¿Quién va de farol?', gel: '¿Quién cumplirá?' }, sent: { banana: 'Tu plátano espera a {name}.', gel: 'Tu gel lo tiene {name}.' },
  doubted: '{name} cree que fallarás. ¡Demuéstraselo!', spot: { reserve: 'Reserva', out: 'Fuera' },
  mySpot: { reserve: 'Estás en la reserva. Entrena: entras el domingo si alguien de tu equipo no lo ha hecho.', out: 'Una reserva ocupó tu puesto.' },
  emotes: 'Gestos', emote: { laugh: 'Risa', doubt: 'Duda', shh: 'Shh', flex: 'Músculo', banana: 'Plátano', gg: 'Buena carrera' },
  notIn: 'Esta vez no participas. ¡Anima a tu club!', counting: '¡En la meta! Contando los últimos entrenos.', madeIt: 'Cumplido', caught: 'Farol pillado', missed: 'No cumplido',
  won: { us: '¡Ganáis!', them: 'Ganan ellos', tie: 'Empate' }, replay: 'Repetir', practice: 'Carrera de práctica', again: 'Otra carrera',
  toFriday: 'Al viernes', toSunday: 'Al domingo', didYou: '¿Hiciste lo que dijiste?', yesMade: 'Sí', noMissed: 'No',
  signIn: 'Inicia sesión y únete a un club para correr.', noClub: 'Únete a un club para correr.', next: 'Se abre el jueves.', retry: 'Reintentar',
  rule: [{ t: 'Jueves: dilo', d: 'Elige un deporte y di cuántos km harás hasta el domingo.' }, { t: 'Viernes: hazlo', d: 'Tu primer entreno abre una caja.' },
    { t: 'Plátano', d: 'Para un rival que va de farol. Si falla, resbala; si cumple, lo salta.' }, { t: 'Gel', d: 'Un empujón para alguien de tu club que cumple.' },
    { t: 'Domingo: la meta', d: 'Niebla desde el mediodía. Luego ves quién cumplió y quién resbaló.' }],
  sc: { made: 'Cumplido', jump: 'Plátano saltado', gel: 'Con gel', slip: 'Resbalón' }, fine: 'Más',
  fineprint: ['Solo cuenta el deporte que elijas.', 'En la pista: quien haya entrenado el último de cada club. Los demás ven tus km redondeados.', '1 punto es 1 km corriendo, 3 km en bici o 333 m nadando. Máximo 30 puntos al día.', 'Lo mínimo que puedes decir es cerca del 90% de lo que hiciste en ese deporte la última semana.', 'Si fallas sin plátano, no pierdes nada.',
    'Si ganáis, te llevas 150 monedas si has entrenado. Cumplir son 50 monedas.', 'Niebla: domingo a las 12:00 UTC. Meta: 20:00. Resultado: 21:00.', '¿No hay un club rival de vuestro tamaño? Corréis contra un equipo de jefes.'],
  err: { generic: 'No ha funcionado. Inténtalo de nuevo.', closed: 'Ya está cerrado. La próxima es el jueves.', fog: 'Hay niebla: no más objetos.', taken: 'Alguien se te adelantó.', range: 'Es demasiado poco o demasiado.', nobox: 'Entrena primero para abrir tu caja.', used: 'Ya has usado tu caja.', target: 'No puedes elegir eso.', out: 'No estás en esta carrera.', club: 'Únete a un club para correr.', auth: 'Inicia sesión y únete a un club para correr.' } };
Object.assign(es.bl, {
  map: { forest: 'Bosque Oscuro', summit: 'Paso de la Cumbre', blizzard: 'Cresta Ventisca', village: 'Pueblo Costero' },
  mapRule: { forest: 'Niebla todo el finde: nadie ve los km del otro club hasta la meta.', summit: 'Sin números: solo una flecha dice quién va delante.',
    blizzard: 'Dos tormentas de 3 h, avisadas el viernes. Los km del otro club en una tormenta solo salen cuando acaba.', village: 'La carrera de siempre: ves al otro club hasta la niebla del domingo.' },
  mapThis: 'Este finde', mapTell: 'Mapa', storms: 'Tormentas', stormNow: '¡Tormenta! Sus km llegan a las {t}', ahead: { up: 'Vais por delante', down: 'Van por delante', level: 'Empatados' },
});
Object.assign(es.bl.item, { fog: 'Bomba de niebla', flare: 'Bengala', poker: 'Cara de póquer', buddy: 'Compi de entreno', horn: 'Cuerno', envelope: 'Sobre sellado', mark: 'Marca rival', recall: 'Rectificar', relic: 'Reliquia' });
Object.assign(es.bl.what, { fog: 'Los km de tu club desaparecen para el otro club 12 h y luego llegan de golpe.', flare: 'Disipa ahora mismo la bomba de niebla del otro club.',
  poker: 'El otro club ve tu reto como ? hasta el resultado.', buddy: 'Tú y alguien de tu club entrenáis con menos de 3 h de diferencia: +5% de vuestro reto.',
  horn: 'Quien de tu club entrene en las próximas 4 h abre otra caja.', envelope: 'Tus km desde ahora quedan ocultos para el otro club y luego caen de golpe.',
  mark: 'Elige un rival. Si entrenas más que él al final: +10% de tu reto.', recall: 'Cambia tu reto una vez, arriba o abajo. Todos ven que lo cambiaste.' });
Object.assign(es.bl.who, { mark: '¿A quién marcas?', buddy: '¿Con quién entrenas?', envelope: 'Se abre en', recall: 'Tu nuevo reto' });
Object.assign(es.bl.sent, { fog: 'Tu bomba de niebla está activa', flare: 'Tu bengala disipó su niebla', poker: 'Cara de póquer puesta', buddy: 'Entrenas con {name}', horn: 'Tu cuerno suena',
  envelope: 'Tu sobre está sellado', mark: 'Has marcado a {name}', recall: 'Cambiaste tu reto', relic: 'Tu reliquia está activa' });
Object.assign(es.bl.err, { nofog: 'No están en una bomba de niebla.' });
Object.assign(es.bl, {
  relic: { forest: 'Farol', summit: 'Cuerda', blizzard: 'Quitanieves' },
  relicWhat: { forest: 'Levanta la niebla del bosque: tu club ve al otro club 6 h.', summit: 'Tu club ve la diferencia real 6 h.', blizzard: 'Tu club ve a través de las tormentas 6 h.' },
  play: 'Jugar', hours: '{n} h', sealed: 'Sellado',
  fx: { fogUs: 'Tu bomba de niebla oculta a tu club hasta las {t}', fogThem: 'Su club está en una bomba de niebla hasta las {t}', horn: '¡Cuerno! Entrena antes de las {t} para otra caja', relic: 'Tu {name} está activo hasta las {t}',
    poker: 'Cara de póquer', envelope: 'Sellado hasta las {t}', mark: 'Marcado', buddy: 'Compi de entreno', recall: 'Cambió su reto' },
});
Object.assign(es.pg, { ranks: 'Rangos', rank1v1: '1v1', rankClub: 'Club', noClub: 'Aún sin club' });
Object.assign(es.bl.fx, { fogUs: 'Tu bomba de niebla: ven los km de tu club hasta las {at}. El resto sale a las {t}.', fogThem: 'Bomba de niebla en su club: ves sus km hasta las {at}. El resto sale a las {t}, o ya con una Bengala.' });
Object.assign(es.bl, { seen: 'Últimos km vistos: {t}', seenWhy: { fog: 'Niebla', storm: 'Tormenta' } });
Object.assign(es.bl, { whyUs: 'Por qué ganasteis', whyThem: 'Por qué ganaron', kmIn: '({km} km)', worth: '{km} km = {n} puntos', ptsShort: 'pts',
  hint: { swim: 'Tus 3 últimos findes: {lo}–{hi} km nadando', bike: 'Tus 3 últimos findes: {lo}–{hi} km en bici', run: 'Tus 3 últimos findes: {lo}–{hi} km corriendo' },
  verb: { swim: 'Nada', bike: 'Pedalea', run: 'Corre' },
  lead: { left: '{verb} {km} más para cumplir tu apuesta (+10%)', last: 'Últimas horas: {verb} {km} más para cumplir tu apuesta', made: 'Apuesta cumplida: el +10% es tuyo. Cada km sigue contando.' },
  why: { made1: '{names} cumplió lo que dijo (+{n} pts)', made: '{names} cumplieron lo que dijeron (+{n} pts)', caught: '¡Pillado! {name} dijo {call} e hizo {did} (−{n} pts)', jump: '{name} saltó el plátano (+{n} pts)', missed: 'A {name} le faltaron {km}' },
  recalled: '¡{name} cambió su apuesta a {km}!' });
es.raceTut = {"title": "Tutorial de la carrera de club", "skip": "Saltar tutorial", "yourTurn": "Te toca ↓", "go": "¡A correr!", "again": "Jugar el tutorial", "hello": {"t": "La carrera de club", "d": "Tu club contra otro, cada fin de semana. Di tus km, hazlos y pilla sus faroles. Te lo enseño en una carrera de práctica."}, "sport": {"t": "Jueves: elige tus deportes", "d": "Marca lo que vas a entrenar este fin de semana: nadar, bici, correr o una mezcla. Solo cuenta lo que marques."}, "call": {"t": "Di tus km", "d": "Elige tus km objetivo del fin de semana. Nadie lo ve hasta el domingo."}, "sealed": {"t": "¡Sellado!", "d": "Haz tu apuesta antes del domingo por la noche y ganas un +10% extra. Pulsa Siguiente para saltar al viernes."}, "train": {"t": "De viernes a domingo: entrena", "d": "Tus entrenos de verdad mueven a tu corredor. Esta línea siempre te dice cuántos km te faltan."}, "bars": {"t": "Quién va ganando", "d": "Cada barra se llena hacia lo que dijo ese corredor. Los números son puntos: 1 km corriendo = 3 km en bici = 333 m nadando. Gana quien más puntos tenga."}, "box": {"t": "Abre tu caja", "d": "Cada corredor recibe una caja por fin de semana con una carta dentro. Tócala, o pulsa Siguiente, ¡y juega una!"}, "cards": {"t": "Cartas en juego", "d": "Un plátano apuesta a que un rival fallará: si falla, resbala −20%; si cumple, salta +10%. La niebla oculta los km de tu club; una bengala despeja los suyos."}, "sunday": {"t": "Al domingo", "d": "Las últimas horas. Pulsa Siguiente para saltar al domingo por la noche."}, "ask": {"t": "¿Lo cumpliste?", "d": "En una carrera real, Strava responde por ti. Aquí eliges tú: toca no para ver un farol pillado, o Siguiente para sí."}, "reveal": {"t": "La revelación", "d": "Tus puntos, tu bonus por cumplir y el total que va a tu club."}, "why": {"t": "Por qué fue así", "d": "Quién fue pillado, quién saltó un plátano, quién cumplió. Eso decide el fin de semana."}, "bye": {"t": "¡Ya estás listo!", "d": "Así es la carrera de club. Dilo el jueves, hazlo el fin de semana y ojo con los plátanos. ¡Suerte!"}};

// 0079: cualquier mezcla de deportes en la carrera del club
Object.assign(es.bl, { mixHow: 'Marca cada deporte que vas a entrenar. Más de uno: apuestas en puntos.', mixOn: 'Cuenta todo lo que marques, en puntos: 1 km corriendo = 3 km en bici = 333 m nadando.',
  worthMix: '{n} puntos: {list}', kmOf: '{km} km de {sport}', orList: ' o ', unit: { km: 'km', pts: 'pts' } });
Object.assign(es.bl.train, { mix: 'Entrena para abrir tu caja.' }); Object.assign(es.bl.verb, { mix: 'Entrena' });
Object.assign(es.bl, { moreRacing: '{n} más corriendo', res: { title: 'Resultados', open: 'Resultados completos', back: 'Volver a la carrera', made: 'Cumplió su apuesta', jump: 'La cumplió saltando un plátano', slip: 'Resbaló en un plátano', missed: 'No cumplió su apuesta', off: 'No corren: {names}' } });
Object.assign(es.ranked, { arena: { new: 'Nueva arena desbloqueada', go: 'Correr aquí', where: 'Tus duelos de {ladder} ahora se corren aquí',
  bronze: { bike: 'Camino rural', run: 'Sendero del parque', swim: 'Lago de boyas' }, silver: { bike: 'Circuito urbano', run: 'Pista del colegio', swim: 'Piscina municipal' },
  gold: { bike: 'Curvas de la costa', run: 'Maratón de la ciudad', swim: 'Piscina del club' }, platinum: { bike: 'Velódromo de madera', run: 'Pista cubierta', swim: 'Piscina de competición' },
  diamond: { bike: 'Final en la montaña', run: 'Estadio nacional', swim: 'Piscina del campeonato' }, champion: { bike: 'Gran bulevar', run: 'Estadio de la final mundial', swim: 'Piscina de la final mundial' } } });
Object.assign(es.gameSet, { online: 'Mostrar cuando estoy en línea', onlineNote: 'Tus amigos y tu club ven un punto verde mientras tienes la app abierta.' });
es.online = { now: 'En línea ahora' };
es.drill.away = { swim: 'Tu atleta está nadando en tu base', bike: 'Tu atleta está pedaleando en tu base', run: 'Tu atleta está corriendo en tu base' };
// the race's how-to (race-howto.js)
es.rh = {"tabs": {"rules": "Reglas", "cards": "Cartas"}, "note": "Tu club contra otro, cada fin de semana. Apuesta, cúmplelo y pilla sus faroles.", "steps": ["Apuesta", "Entrena", "Cartas", "Final"], "step": ["Jueves: marca tus deportes y apuesta tus km. Nadie lo ve.", "De viernes a domingo: tus entrenos reales mueven a tu corredor.", "Tu primer entreno abre una caja. Juega su carta.", "El domingo por la noche se va la niebla: cumplido +10%, pillado −20%."], "cardsNote": "Cada caja trae un plátano, un gel y dos más. Toca una carta para verla en juego.", "you": "Tú", "rival": "Rival", "mate": "+ compañero", "beat": {"banana": ["Lanza un plátano a un rival que crees que va de farol.", "No cumple: resbala, −20%.", "Cumple: lo salta, +10%."], "gel": ["Dale un gel a un compañero.", "Cumple su apuesta: +5% extra."], "fog": ["Tu club entra en la niebla: no ven tus km.", "12 h después tus km llegan de golpe."], "flare": ["Su club se esconde en una bomba de niebla.", "Lanza una bengala: adiós niebla, ves sus km."], "poker": ["Cara de póquer: ven tu apuesta como ?", "El resultado la muestra al final."], "buddy": ["Tú y un compañero entrenáis con menos de 3 h de diferencia.", "Los dos ganáis +5% de vuestras apuestas."], "horn": ["Toca el cuerno.", "Los compañeros que entrenen en las próximas 4 h abren otra caja."], "envelope": ["Sella tus km en un sobre.", "Se abre más tarde: caen todos de golpe."], "mark": ["Marca a un rival.", "Entrena más que él al final: +10% de tu apuesta."], "recall": ["Cambia tu apuesta una vez, arriba o abajo.", "Todos ven que lo hiciste."], "relic": ["La reliquia de este mapa: {name}."]}};
// the Ranks road (rank-road-view.js)
es.road = {"claim": "Reclamar", "unlocks": "Desbloquea", "soon": "Próximamente", "best": "Tu mejor escalera: {n} trofeos", "chestFrom": "Del camino de rangos", "chestAria": "Cofre {tier} a {n} trofeos", "map": {"forest": "Bosque Oscuro", "summit": "Paso de la Cumbre", "blizzard": "Cresta Ventisca", "canyon": "Cañón Rojo", "volcano": "Borde del Volcán", "night-city": "Ciudad Nocturna"}, "err": {"generic": "No se pudo reclamar. Inténtalo otra vez.", "road_claimed": "Ya reclamado.", "road_not_yet": "Aún no: gana más duelos."}};
es.van = {"boxes": "{n} por abrir", "rank": "Premios de rango: {n}"};
es.guide.war = { name: 'Carrera de clubes', lines: ['La carrera de clubes: tu club contra otro, cada fin de semana.', 'Dilo. Hazlo. Pilla su farol.'] };
es.siege.cards.shield.d = "El golpe de esta noche no le da.";
es.siege.lobby.title = 'El Asedio';
es.island.name.fort = 'El Asedio';

// 1v1: cualquier distancia, la apuesta, los rangos (js/app/duel-view.js, ranked-view.js)
Object.assign(es.ranked, { post: 'Publicar duelo', kind: { distance: 'Más km', fastest: 'Mejor tiempo' }, bonus: 'extra de rango', bet: 'Apostar', leave: 'Cancelar duelo', have: 'Tienes', less: 'Apostar menos', more: 'Apostar más',
  dist: { '400m': '400 m', '1k': '1 km', '5k': '5 km', '10k': '10 km', '15k': '15 km', half: '21 km', marathon: '42 km' },
  no: { age: 'Podrás apostar cuando tu cuenta tenga 14 días. Buscar rival ya está abierto.', verified: 'Podrás apostar tras 6 entrenos de Strava en 30 días. Buscar rival ya está abierto.' },
  st: { up: 'Vas por delante', down: '{name} va por delante', none: 'Nadie ha entrenado aún', tie: 'Empate', won: '¡Has ganado!', lost: 'Has perdido', void: 'Nadie entrenó. Monedas devueltas.', few: 'Nadie lo aceptó. Monedas devueltas.', off: 'Cancelado. Monedas devueltas.',
    tomorrow: 'Prepárate', take: '¿Lo aceptas?', starts: 'Empieza el {date}', last: 'Último día', left: { one: 'Queda {n} día', other: 'Quedan {n} días' }, result: 'Resultado el {date}', got: 'Te llevas' },
  ranks: 'Rangos', startHere: 'Empiezas aquí', youHere: 'Tú', winBonus: 'Cada victoria', weekMax: 'Máximo semanal', topBet: 'Apuesta máxima', bonusLeft: { one: 'Tu próxima victoria da el extra.', other: 'Tus próximas {n} victorias dan el extra.' } });
es.ranked.f.dist = 'Distancia'; es.ch.dist['15k'] = '15 km'; es.chx.err.ranked_min = 'Pon primero unas monedas.';
es.ranked.rule.strava.t = 'Más km o mejor tiempo';
es.ranked.rule.trophies = { t: 'Trofeos y un extra', d: 'Ganar +{win}, perder −{loss}. Tus primeras {n} victorias en 7 días también dan monedas: más cuanto mayor es tu rango.' };
es.ranked.fine.times = 'Cuenta el tramo más rápido de una carrera en esa distancia, según Strava. El extra necesita un rival que también entrenara.';
es.ranked.bonusDone = 'Ya tienes los extras de esta semana.';
// an upgrade costs carbs too (js/core/jobs.js)
es.gear.err.insufficient_carbs = 'Aún no tienes suficientes carbohidratos. Se ganan entrenando.'; Object.assign(es.jobs, { coins: 'monedas', carbs: 'carbohidratos' });
// the town round the gym (town-view.js)
es.scenery = { btn: 'Cambiar paisaje', title: 'Cambiar paisaje', ville: 'La Ville', greek: 'Puerto griego', 'ville-evening': 'La Ville al atardecer', 'greek-evening': 'Puerto griego al atardecer', 'ville-snow': 'La Ville nevada', 'greek-snow': 'Puerto griego nevado' };
es.town = { club: 'Casa del club', gear: 'Tienda', store: 'Tienda MOSKE', van: 'Furgoneta de reparto', build: 'Construir', rebuild: 'Reconstruir', takes: 'Tarda {n} minutos', done: '{name}: todo listo', coins: 'monedas' };
es.visit = { btn: 'Visitar base', visiting: 'De visita', home: 'Casa', failed: 'No se pudo abrir esa base. Inténtalo en un momento.' };
es.friends = { title: 'Amigos', open: 'Amigos ({n})', note: 'Cualquiera puede ver tu base. Tus amigos además pueden pasear por ella y recuperarse en tus máquinas: desactívalo para quien quieras.', walk: 'Puede pasear por mi base', machines: 'Puede usar mis máquinas de recuperación', none: 'Aún no tienes amigos. Añade uno en el Chat.', failed: 'No se pudo guardar. Inténtalo de nuevo.' };
es.race = { bigNotif: '{name} acaba de meter un buen {sport} para {club}. ¿Tu turno?', bigSee: 'Ir a la carrera' };
es.bl.queue = { title: 'Cola del club', auto: 'Auto', size: '{n}v{n}', how: 'Auto corre con todos los que digan, hasta 9. Los clubes se emparejan por cómo entrenan sus corredores, no por rango.' };
es.bl.err.owner = 'Solo el dueño del club puede cambiar la cola.';
es.bl.rank = { pts: '{n} puntos de liga', next: '{n} para la siguiente división' };
es.bl.board = { title: 'Tabla de jefes', how: 'Los clubes que han ganado a los jefes este mes, por cuánto ganó cada corredor. Los mejores clubes ganan cosméticos especiales. Las carreras contra jefes no dan puntos de liga: solo club contra club.', size: '{n}v{n}', mine: 'Tu club: #{n} de {of}', none: 'Ningún club ha ganado a los jefes este mes todavía.' };
es.club.cr.league = 'Liga';

es.cp.item.showcase = 'Vitrina de trofeos';
es.baseShop.show = 'Presume';
es.cp.showcase = { title: 'Vitrina de trofeos', about: 'Elige los {n} trofeos de jefe que la gente ve en tu vitrina cuando visita tu base.', theirs: 'Los trofeos de jefe que tiene a la vista.', more: 'Mejora la vitrina para tener otro hueco (3 como máximo).', yours: 'Trofeos de jefe', locked: 'Gana a este jefe en una carrera de club', full: 'La vitrina está llena: caben {n}. Quita uno primero.', remove: 'Quitar {name} de la vitrina' };
es.flair = { title: 'Estandarte y marco de escudo', empty: 'Aún no muestras estandarte ni marco.', how: 'Los 3 mejores clubes de la tabla de jefes de cada mes ganan un estandarte y un marco para cada miembro. Los demás ven los que elijas en tu perfil.', banner: 'Estandarte', frame: 'Marco de escudo', none: 'Ninguno', place: '{n}.º puesto', failed: 'No se ha guardado. Inténtalo otra vez.', aria: 'Estandarte de la tabla de jefes: puesto {banner}. Marco: puesto {frame}.' };
es.testLevels.group.show = 'Vitrina';
// the four 1v1 ladders (0078)
Object.assign(es.ranked, { pts: '{n} pts', ladder: { best: 'Cuenta tu mejor entreno en {h} horas: el más largo o el más rápido.', tri: 'Triatlón: {h} horas, y cuenta cada nado, salida en bici y carrera, en puntos (1 km a pie = 3 km en bici = 333 m nadando).', also: 'También buscando: {list}' } });
es.ranked.kind.best = 'Entreno más largo';
es.ranked.ladderName = { run: 'Correr', bike: 'Bici', swim: 'Nadar', tri: 'Triatlón' };
// el cambio del 15 de diciembre: el club es la única base
Object.assign(es.nav, { club: 'Club', ranks: 'Rankings' });
es.lobby = { coins: '{n} monedas', pass: 'Pase de batalla', chest: { one: 'Abre tu cofre', other: 'Abre tus {n} cofres' }, closet: 'Tu armario', friends: 'Amigos', trophies: 'Trofeos' };
es.club.room = { aria: 'La sala de {name}. Toca para ver a sus miembros.', members: 'Miembros' };
es.guide.locked.club = '{name} se abre cuando estés en un club. Búscalo en la pestaña Club.';
es.guide.chests.lines = ['¡Tu primer entreno ya está! Cada entreno da XP, monedas y un cofre.', 'Abre cofres para conseguir monedas, equipación y conjuntos. A más esfuerzo, mejor cofre.', 'Ahora compite con alguien: el 1v1 está en la pestaña Batalla.'];
es.guide.shop.lines = ['La tienda está abierta: equipación, conjuntos y material para tu atleta.', 'Pruébatelo en el armario. Lo que llevas se ve en tu club, en tu perfil y en cada carrera.'];
es.guide.clubs = { name: 'Clubes', lines: ['Esta es la pestaña Club. Un club es un equipo con su propia sede.', 'Únete a uno o crea el tuyo. Cada fin de semana corréis juntos contra otros clubes.'] };
es.guide.ranked.lines = ['Esto es Batalla. 1v1 es tú contra un atleta de tu rango.', 'Elige tu deporte y entrena. Solo cuenta el entreno.', 'Si ganas, subes de rango. Tus trofeos también cuentan para tu club.'];

// ---- perfiles, clasificaciones, avisos (social) ----
es.rankName = { bronze: 'Bronce', silver: 'Plata', gold: 'Oro', sapphire: 'Zafiro', ruby: 'Rubí', elite: 'Élite', pro: 'Pro', titan: 'Titán', moske: 'MOSKE', challenger: 'Retador' };
es.prof = {
  title: 'Perfil', bd: { 'club-hall': 'Sede del club', 'track-dawn': 'Pista al amanecer', lockers: 'Vestuario', 'pool-blue': 'Piscina azul', velodrome: 'Velódromo', 'rain-city': 'Ciudad con lluvia', 'mountain-pass': 'Puerto de montaña', 'snow-village': 'Pueblo nevado', 'boss-lair': 'Guarida del jefe', 'titan-arena': 'Arena Titán', 'moske-hall': 'Sala MOSKE', 'challenger-peak': 'Cima del Retador' },
  ribbon: { sky: 'Cielo', pine: 'Pino', coral: 'Coral', plum: 'Ciruela' },
};
Object.assign(es.prof, {
  edit: 'Cambia tu escenario', stageAria: '{name}, nivel {n}', lvl: 'Nivel {n}', unranked: 'Aún sin rango', addCountry: 'Añade tu país', prizeAlt: 'Estandarte de la tabla de jefes, puesto {n}',
  levels: 'Niveles', toNext: '{n} XP para el siguiente nivel', wins: 'Victorias', races: 'Carreras de club ganadas', bosses: 'Jefes vencidos', medals: 'Medallas', cups: 'Trofeos de jefes', noCups: 'Gana a un jefe con tu club para llevarte su trofeo.',
  onlyYou: 'Solo lo ves tú', week: 'Tus últimos 7 días', sessions: 'Entrenos', time: 'Tiempo',
  tab: { backdrop: 'Fondo', platform: 'Plataforma', banner: 'Estandarte', prizes: 'Premios del club' },
  howCoins: '{n} monedas', howRank: 'Llega a {rank} en 1v1 para desbloquearlo.', howBoss: 'Gana a un jefe con tu club para desbloquearlo.', poor: 'Aún no tienes monedas suficientes. Se ganan entrenando.', buyAria: 'Comprar {name} por {n} monedas', bought: 'Ya es tuyo: {name}',
  country: 'Tu país', countryNote: 'Lo eliges tú. Se ve en tu perfil y te pone en la tabla de tu país.', countrySearch: 'Busca un país', countryNone: 'No mostrar país', noMatch: 'No hay ningún país con ese nombre.',
});
es.board = { players: 'Jugadores', clubs: 'Clubes', club: 'Club', rank: 'Rango', points: 'Puntos', trophies: 'Trofeos', whoAria: 'Quién', whatAria: 'Qué', spanAria: 'Desde cuándo',
  who: { friends: 'Amigos', club: 'Club', country: 'País', global: 'Mundo' }, what: { run: 'Correr', bike: 'Bici', swim: 'Nadar', tri: 'Tri' }, span: { week: 'Esta semana', season: 'Temporada', all: 'Siempre' },
  change: 'Cambiar', clubsTitle: 'Los mejores clubes', clubsHow: 'Los puntos se ganan en las carreras de fin de semana contra otros clubes.', note: 'El nivel cuenta la XP de tus entrenos. Los deportes cuentan los trofeos de 1v1.',
  signIn: 'Inicia sesión para ver tu puesto.', needCountry: 'Elige tu país para ver su tabla. Puedes cambiarlo cuando quieras.', pickCountry: 'Elige tu país', needClub: 'Únete a un club para ver quién va primero.', findClub: 'Buscar un club',
  more: 'Ver más', noClubs: 'Aún no hay clubes. ¡Crea el primero!', alone: 'Añade amigos y compite con ellos en esta tabla.', emptySpan: 'Aún no ha entrenado nadie. ¡Sé el primero!', emptyDuels: 'Aún no ha competido nadie aquí. ¡Empieza un 1v1!',
  notOn: 'Aún no estás en esta tabla. Con un entreno entras.', notOnDuels: 'Aún no estás en esta tabla. Termina un 1v1 en este deporte.', members: { one: '{n} miembro', other: '{n} miembros' } };
es.safety = { report: 'Denunciar', block: 'Bloquear', unblock: 'Desbloquear', reportName: 'Denunciar a {name}', why: '¿Qué pasa?', note: 'Cuéntanos más (si quieres)', send: 'Enviar', reportNote: 'Leemos todas las denuncias. No sabrá que has sido tú.',
  reason: { messages: 'Mensajes groseros o no deseados', name: 'Nombre ofensivo', photo: 'Foto ofensiva', cheating: 'Hace trampas', other: 'Otra cosa' }, reported: 'Gracias, lo miraremos', tooMany: 'Son muchas denuncias para un día. Prueba mañana.', failed: 'No ha funcionado. Inténtalo otra vez.',
  blockSure: '¿Bloquear a {name}? No verás sus mensajes, no podrá escribirte y dejaréis de ser amigos.', blocked: 'Has bloqueado a {name}', unblocked: 'Has desbloqueado a {name}', isBlocked: 'Has bloqueado a {name}.', pickMessage: 'Denunciar su último mensaje' };
es.gear.err.lobby_locked = 'Ese aún no lo has desbloqueado.';
// las apps del móvil: Apple Health y Health Connect (js/app/health.js)
es.health = {
  ios: "Apple Health", android: "Health Connect", why: "Los entrenos que grabó tu reloj o tu móvil entran solos al abrir el juego: tipo, tiempo, distancia y calorías. Solo para tu diario y el juego, nunca para anuncios.",
  connect: "Conectar {app}", sync: "Sincronizar", off: "Dejar de leer", on: "Conectado", proof: "Grabado por tu dispositivo", bonus: "Grabado +10%",
  synced: "{n} entrenos nuevos", synced1: "1 entreno nuevo", none: "Nada nuevo en los últimos 7 días", failed: "No se pudo leer {app}. Revisa sus permisos en los ajustes del móvil.", missing: "{app} aún no está en este móvil.",
};
// the Journal after the 15 December rework: the day's card, and what a workout did (js/app/after-view.js)
es.jh = { restOk: 'Según el plan', restTitle: 'Descansa y recupera', restSub: 'Descansar es parte del plan. Tu racha sigue a salvo.', restPast: 'Bien descansado', restPastSub: 'Era un descanso planeado. Tu racha siguió.',
  free: 'Día libre', freeTitle: 'Aún no hay nada planeado', freePast: 'Sin entreno', freeToday: 'Entrena y tu entreno aparecerá aquí solo. O planea uno ahora.', freeLater: 'Planea una sesión para este día.', freeLaterShort: 'Nada planeado',
  loadGone: 'Los detalles de cada entreno se guardan 7 días, así que no podemos comparar semanas anteriores.' };
es.after = { title: 'Lo que logró tu entreno', chests: '{n} cofres', chestWaits: 'Te está esperando', chestDone: 'Abierto', coins: '+{n} monedas', clubShare: 'y {n} para tu club', duel: '1v1 contra {name}', duelNone: 'Tu 1v1',
  race: 'Carrera de clubes contra {name}', raceNone: 'La carrera de tu club', boss: 'Pelea contra el jefe con tu club', counts: 'Este entreno cuenta', ahead: 'Vas por delante', behind: 'Va por delante', none: 'Ninguna batalla en marcha', find: 'Busca un 1v1 para tu próximo entreno' };
// the first run (js/app/welcome.js)
es.welcome = { aria: 'Te damos la bienvenida a Sprint Ville', fightT: 'Tu entreno lucha por ti', fight: 'Cada entreno suma en tus batallas. Sin entreno no hay victoria.',
  sportT: '¿Qué entrenas?', sport: 'Elige uno o varios.', s: { run: 'Correr', bike: 'Bici', pool: 'Nadar', gym: 'Gimnasio' },
  logT: 'Trae tus entrenos', stravaT: 'Con Strava', strava: 'Tus carreras, salidas en bici y nados llegan solos y cuentan en todas las batallas.', account: 'Crea tu cuenta', accountWhy: 'La necesitas para conectar Strava.',
  handT: 'A mano', hand: 'Planea tu semana y apunta el gimnasio en el Diario.',
  goT: 'Elige tu primera pelea', duelT: '1v1', duel: 'Tú contra un atleta de tu rango.', clubT: 'Únete a un club', club: 'Corred contra otros clubes y luchad juntos contra jefes.', journal: 'Abrir mi Diario',
  start: 'Vamos', next: 'Siguiente', later: 'Más tarde', skip: 'Saltar', back: 'Atrás', step: 'Paso {n} de {of}' };
// words left over from the old game (own base, workshop, carbs), and workouts that come from any watch or phone
es.app.description = 'Sprint Ville: tu entreno gana batallas para ti y tu club.';
Object.assign(es.ui, { unlockRoom: es.ui.unlockMore });
Object.assign(es.gear, { invNoFuel: 'Aún no tienes nutrición. Los cofres traen botellas.', fuelNote: 'Una activa a la vez. Un gel potencia tu próximo entreno, cuando llegue; la comida potencia cada sesión durante unas horas.' });
es.gear.res.aria = '{coins} monedas, guardas hasta {cap}';
Object.assign(es.gear.err, { unknown_item: 'Ese artículo no está en la tienda.' });
es.boot = { loading: 'Abriendo las puertas…', lite: 'Tu última visita se cerró sola, así que la sala carga en modo ligero unos días.' };
es.gameSet.musicNote = 'Música de fondo';
es.baseShop.inStash = 'Está en tu inventario.';
Object.assign(es.coach, { verified: 'Grabada. Esa cuenta. Recupera bien.', markedDone: 'Marcada como hecha. Graba la próxima con tu reloj o Strava para que cuente.', default: 'Las misiones se completan cuando llega tu entreno grabado.' });
es.coach.moment.stravaNudge = 'Conecta Strava. Los entrenos grabados dan XP y completan misiones.';
es.xp.reason.proof = 'No cuenta: grábala con tu reloj, tu móvil o Strava para ganar XP.';
es.feat.ui.honest = 'Solo cuentan los entrenos grabados, nunca metidos a mano ni en máquina (pesas: registradas en la app, con el check-in del gimnasio). Los números imposibles se ignoran sin más.';
es.guide.journal.lines = ['¡Hola! Este es tu Diario: tu semana, tus entrenos y lo que ganaron.', 'En Eventos, arriba, hay carreras que corres donde vives.'];
for (const id of ['base', 'siege', 'shop']) delete es.guide[id];
es.cp.vpAria = 'La sala. Arrastra para moverte, pellizca o usa los botones para hacer zoom. Toca algo para usarlo.';
es.cp.display.about = 'Elige los {n} trofeos que ve la gente.';
es.cp.showcase.about = 'Elige los {n} trofeos de jefe que ve la gente.';
// ---- la carrera de club, versión 3: km (race-view.js, race-intro.js, race-replay.js, race-howto.js, race-tutorial.js, battle-view.js) ----
es.rc = {
  day: { thu: 'Jue', fri: 'Vie', sat: 'Sáb', sun: 'Dom' }, week: { call: 'Apuesta', go: 'Salida', race: 'Carrera', finish: 'Meta' },
  time: { dh: '{d} d {h} h', h: '{h} h', m: '{m} min' },
  sport: { run: 'Correr', bike: 'Bici', swim: 'Nadar', tri: 'Triatlón' }, queueName: '{sport} {n}v{n}', oldRace: 'Carrera de club {n}v{n}', vsBosses: 'contra jefes',
  line: { left: 'Quedan {t}.', count: 'Contando los últimos entrenos.', ready: 'Las apuestas están hechas. La carrera empieza en {t}.',
    lead: { us: 'Vais ganando por {n}.', them: 'Os ganan por {n}.', tie: 'Empatados.' }, won: { us: '¡Habéis ganado por {n}!', them: 'Os han ganado por {n}.', tie: 'Empate.' },
    tri: { us: 'Ganáis en deportes, {n} a {m}.', them: 'Os ganan en deportes, {n} a {m}.', tie: 'Empatados.' }, triLevel: { us: '{n} deportes cada uno, pero vuestra ventaja es mayor.', them: '{n} deportes cada uno, pero su ventaja es mayor.', tie: 'Empatados.' },
    triWon: { us: '¡Habéis ganado {n} deportes a {m}!', them: 'Os han ganado {n} deportes a {m}.', tie: 'Empate.' }, triWonLevel: { us: '{n} deportes cada uno. Vuestra ventaja era mayor: ¡ganáis!', them: '{n} deportes cada uno. Su ventaja era mayor: ganan ellos.', tie: 'Empate.' } },
  sportsHeld: 'deportes', held: { us: 'Ganáis', them: 'Os ganan', tie: 'Empate' }, calledTogether: 'Apostado entre todos', trained: 'Entrenado {n}', tactics: 'táctica',
  hidden: { sunday: 'Sus últimas horas están ocultas. Lo último visto: {t}.', fog: 'Se esconden en una bomba de niebla. Lo último visto: {t}.' },
  part: { title: 'Tu parte', called: 'Apostado', done: 'Hecho', togo: 'Te falta', made: 'Cumplida' }, bonus: '+{n} %',
  counts: { run: 'Has corrido {did} km: cuentan como {n}.', bike: 'Has rodado {did} km: cuentan como {n}.', swim: 'Has nadado {did} km: cuentan como {n}.', pts: '{did}: {n}' },
  room: 'Aún te cuentan {n} más ({max} por persona).', full: 'Has llegado al tope: {max} por persona.', extra: 'También suma para tu club: {list}.',
  doubted: '{name} te ha puesto un plátano delante. Si no cumples, pierdes un {n} %.', gelled: 'Un compañero te ha dado un gel: +{n} % si cumples.', boxHow: 'Tus primeros km abren tu caja.',
  end: { made: 'Has cumplido tu apuesta: +{n} % de km.', jump: 'Has cumplido saltando un plátano: +{n} % de km.', slip: 'No has cumplido y has resbalado con un plátano: −{n} % de km.', missed: 'No has cumplido tu apuesta. Tus km han contado igual.' },
  calls: 'Apuesta', ofCall: 'de {n}', calledDone: 'Apostó {called}, lleva {done}', uncalled: 'sin apostar, también suma', poker: 'Cara de póquer: apuesta oculta. Lleva {done}.',
  nudge: 'Avisar', nudged: 'Avisado', react: 'Reaccionar', recalled: '{name} ha cambiado su apuesta a {n}',
  watch: 'Ver la carrera', watchEnd: 'Ver la carrera otra vez',
  happened: 'Qué ha pasado', nothing: 'Todavía no ha entrenado nadie. Los primeros km saldrán aquí.', replay: 'Ver la repetición en 3D', swaps: 'Cambios de líder: {n}', chartAria: 'Tu club {us}, el otro club {them}. Cambios de líder: {n}.',
  story: { made: '{name} ha cumplido: +{n} %', madeYou: 'Has cumplido: +{n} %', jump: '{name} ha saltado un plátano: +{n} %', jumpYou: 'Has saltado un plátano: +{n} %', slip: '{name} ha resbalado con un plátano: −{n} %', slipYou: 'Has resbalado con un plátano: −{n} %',
    banana: 'A {name} le espera un plátano: −{n} % si no cumple', bananaYou: 'Te espera un plátano: −{n} % si no cumples', swap: { us: 'Os pusisteis por delante el {day}', them: 'Se pusieron por delante el {day}' } },
  weekend: 'Este fin de semana', rule: { one: 'Gana quien haga más km.', tri: 'Gana dos de tres: nadar, bici y correr.' }, foeBoss: 'Contra los jefes.', record: 'Balance de tu club', wl: '{w}–{l}', best: 'Especialidad',
  change: 'Cambiar la carrera', queue: '¿Qué corréis?', foe: { club: 'Otro club', boss: 'Jefes' }, queueWarn: 'Otro deporte: las apuestas que no encajen se borran y avisamos a esos miembros.', keep: 'Cancelar', save: 'Guardar',
  yourCall: 'Tu apuesta', callOne: { run: '¿Cuánto vas a correr?', bike: '¿Cuánto vas a rodar?', swim: '¿Cuánto vas a nadar?' }, callTri: 'Apuesta tus km', callTriHow: 'Con un deporte basta.', lock: 'De viernes a domingo. Se cierra en {t}.',
  deal: 'Si cumples, tus km cuentan un {n} % más.', secret: 'Secreta hasta que se cierren las apuestas, en {t}.',
  whosIn: 'Quién se apunta', few: 'Con menos de 3 corréis contra jefes.', lessThan: 'Tal como estáis, corréis {n}v{n}.', fullTeam: 'Equipo completo. Los demás quedan de reserva.', hasCalled: 'Ha apostado', notYet: 'Aún no',
  past: 'Últimas carreras', res: { us: 'Ganada', them: 'Perdida', tie: 'Empate' }, boardHow: 'Los clubes que han ganado a los jefes este mes, por ventaja. Los mejores ganan cosméticos especiales. Solo club contra club da puntos de liga.',
  offline: 'No hemos podido cargar la carrera.', sitOut: 'Tu club no apostó este fin de semana. La próxima apuesta es el jueves.',
  next: { lock: 'Cerrar las apuestas', go: 'Empezar la carrera', sunday: 'Ir al domingo', yes: 'Sí, todo', no: 'No he llegado' },
  intro: { ready: 'Las apuestas están hechas', race: '¡Ya!', tap: 'Toca para saltar' },
  film: { first: { us: 'Os ponéis por delante', them: 'Se ponen por delante' }, lead: { us: '¡Os ponéis líderes!', them: 'Se ponen líderes' }, swap: { us: '{sport}: ¡es vuestro!', them: '{sport}: se lo quedan' }, now: { us: 'Vais por delante', them: 'Van por delante', tie: 'Empatados' } },
  how: { title: 'La carrera de club', note: 'Tu club contra otro, cada fin de semana. Gana quien haga más km.',
    steps: [{ t: 'Apuesta', d: 'Jueves: di cuántos km vas a hacer.' }, { t: 'Entrena', d: 'De viernes a domingo: cada km suma para tu club.' }, { t: 'Juega', d: 'Tus primeros km abren una caja. Juega su carta.' }, { t: 'Gana', d: 'Domingo por la noche: ganan más km. En triatlón, dos de tres deportes.' }],
    made: 'Cumplida', slip: 'Resbalón', lead: 'Vais ganando',
    fine: ['A cada persona le cuentan hasta 30 km corriendo, 90 km en bici y 10 km nadando.', 'Los km se redondean hacia arriba: enteros, y nadando a medio km. Nadie ve tu tiempo, ritmo, ruta ni pulso.', 'Si cumples tu apuesta: +10 % de tus km. Si no, no pierdes nada, salvo que haya un plátano delante: −20 %.',
      'Cartas y apuestas juntas mueven a un club un 15 % como mucho, un 30 % contra los jefes.', 'Triatlón con un deporte para cada uno y otro empatado: gana la mayor ventaja en porcentaje.', 'Tu apuesta mínima es más o menos el 90 % de tu ritmo de la última semana en ese deporte.',
      'Las apuestas se cierran el jueves a las 20:00 UTC. La carrera va del viernes a las 00:00 al domingo a las 20:00 UTC. Desde el domingo a las 12:00 no ves sus km nuevos.', '¿No hay ningún club de vuestro tamaño y nivel? Corréis contra un equipo de jefes.', 'Si ganáis, te llevas 150 monedas si has entrenado. Cumplir tu apuesta son 50 más.'] },
  tab: { wait: 'Apuesta', called: 'Apostado', ready: 'A punto', up: 'Ganáis', down: 'Por detrás', level: 'Empate', won: 'Ganada', lost: 'Perdida', tie: 'Empate', live: 'En vivo' },
  boss: { title: 'Corre contra los jefes', what: 'La misma carrera de club, contra un equipo de jefes a la altura de tu club.', when: 'Os tocan cuando ningún club encaja con el vuestro, o cuando el dueño los elige.', cards: 'Contra los jefes la táctica vale el doble: hasta un 30 %.', trophy: 'Ganadles y llevaos trofeos y un puesto en la tabla de jefes.',
    on: 'Tu club corre contra los jefes este fin de semana.', off: 'Tu club busca a otro club.', pick: 'Correr contra los jefes', unpick: 'Correr contra otro club', owner: 'El rival lo elige el dueño del club.', open: 'Abrir la carrera', now: 'En marcha' },
};
es.battle = { duel: '1v1', war: 'Carrera', siege: 'Jefe' };
Object.assign(es.bl, { title: 'Carrera de club', secret: 'Secreta hasta que se cierren las apuestas.' });
Object.assign(es.bl.what, { banana: 'Para un rival que crees que no cumplirá: −20 % de sus km. Si cumple, gana un 10 % más.', gel: 'Para un compañero que crees que cumplirá: un 5 % más de km.', fog: 'Los km de tu club desaparecen para el otro club 12 h y luego llegan de golpe.',
  buddy: 'Tú y un compañero entrenáis con menos de 3 h de diferencia: +5 % de vuestros km a cada uno.', mark: 'Elige un rival. Si al final has entrenado más que él: +10 % de tus km.' });
Object.assign(es.bl.err, { nudged: 'Ya le han avisado hace un momento.', closed: 'Ya es tarde para eso.', owner: 'Solo el dueño del club puede cambiar la carrera.' });
es.raceTut = { title: 'Tutorial de la carrera de club', skip: 'Saltar el tutorial', again: 'Ver el tutorial',
  hello: { t: 'La carrera de club', d: 'Tu club contra otro, cada fin de semana. Gana quien haga más km. Probemos una en un minuto.' }, sport: { t: 'Un deporte por fin de semana', d: 'Tu club corre, rueda, nada o hace triatlón. Todos entrenáis para el mismo marcador.' },
  call: { t: 'Jueves: apuesta tus km', d: 'Di cuánto harás de viernes a domingo. Elige un número que puedas cumplir de verdad.' }, sealed: { t: 'Apostado', d: 'Si cumples, tus km cuentan un 10 % más. Siguiente cierra las apuestas.' },
  board: { t: 'El marcador', d: 'Quién va ganando, de un vistazo: más azul en la barra es que vais por delante.' }, part: { t: 'Tu parte', d: 'Lo que apostaste, lo que llevas y lo que falta. Se llena con tus entrenos reales.' },
  box: { t: 'Abre tu caja', d: 'La abren tus primeros km. Juega una carta: un plátano para un rival, un gel para un compañero.' }, team: { t: 'Tu equipo', d: 'La apuesta y los km de cada uno. Avisa a quien vaya por detrás.' },
  sunday: { t: 'Domingo', d: 'En las últimas horas no ves sus km nuevos. Siguiente te lleva allí.' }, ask: { t: '¿Has cumplido?', d: 'En una carrera real responden tus entrenos. Aquí eliges tú.' },
  result: { t: 'El resultado', d: 'Gana quien haga más km. Cartas y apuestas mueven a un club un 15 % como mucho.' }, bye: { t: '¡Todo listo!', d: 'Apuesta el jueves, entrena el fin de semana y cuidado con los plátanos.' } };
Object.assign(es.rh.beat, { banana: ['Tira un plátano a un rival que crees que no cumplirá.', 'No cumple: resbala, −20 % de km.', 'Cumple: lo salta, +10 % de km.'], buddy: ['Tú y un compañero entrenáis con menos de 3 h de diferencia.', 'Os lleváis los dos un +5 % de vuestros km.'], mark: ['Marca a un rival.', 'Si al final has entrenado más que él: +10 % de tus km.'] });
Object.assign(es.ranked.st, { upBy: 'Ganas por {n}', downBy: '{name} te gana por {n}', upBit: 'Vas justo por delante', downBit: '{name} va justo por delante' });
es.raceTut.go = '¡A correr!';
es.rh.more = 'Más reglas';
// ---- la sede del club (js/app/club-base-view.js, club-social-view.js, chess-view.js; 0083) ----
es.floorPaint.layer.items = 'Objetos';
Object.assign(es.cp.item, { 'mission-board-locker': 'Pizarra' });
Object.assign(es.bottle['recovery-mix'], { does: 'Cada entreno da un 20% más de XP durante 24 horas.', effect: '+20% XP · 24 h', drunk: '¡+20% de XP durante 24 horas!' });
Object.assign(es.bottle['build-brew'], { does: 'Cada entreno da un 30% más de XP durante 24 horas.', effect: '+30% XP · 24 h', blurb: 'Fuerte, oscuro y algo amargo. Los grandes días empiezan aquí.', drunk: '¡+30% de XP durante 24 horas!' });
delete es.bottle.why.idle; delete es.bottle.whyLong.idle;
es.gear.fuel['recovery-mix'] = { name: 'Mezcla de recuperación', blurb: 'Corta, aislada y helada. De vuelta en pie de un trago.' };
es.gear.fuel['build-brew'] = { name: 'Brebaje de obra', blurb: 'Fuerte, oscuro y algo amargo. Los grandes días empiezan aquí.' };
Object.assign(es.club.err, { not_leader: 'Solo los líderes y colíderes pueden hacerlo.', bad_amount: 'Elige primero una cantidad.', give_week: 'Ya has dado el máximo de esta semana.', bank_low: 'El banco del club aún no tiene monedas suficientes.',
  unknown_item: 'La tienda no vende eso.', owned: 'El club ya lo tiene.', level_low: 'El club aún no tiene nivel suficiente.', top: 'Tu club ya está en el nivel máximo.', closed_floor: 'Esa parte del suelo aún no está abierta.', not_owned: 'El club aún no tiene eso.',
  buff_on: 'Todavía hay uno activo.', buff_week: 'Ese era el último de esta semana.', saved_full: 'Tu lista está llena. Quita antes un club.', note_empty: 'Escribe algo primero.', note_long: 'Es demasiado largo para una nota.', slow_down: 'Con calma: espera un momento e inténtalo otra vez.',
  not_in_club: 'Ya no está en tu club.', chess_on: 'Ya tenéis una partida en marcha.', not_turn: 'No es tu turno.', bad_move: 'Esa jugada no ha entrado. Inténtalo otra vez.', not_yet: 'Aún no: tiene tres días para mover.' });
es.clubBase = {
  edit: 'Editar sala', editHow: 'Toca uno para ponerlo en la sala y arrástralo a su sitio.', editNone: 'Todo lo que tiene el club está puesto. Compra más en la tienda.',
  ago: { now: 'ahora mismo', m: 'hace {n} min', h: 'hace {n} h', d: 'hace {n} d' },
  bank: { title: 'Banco del club', aria: 'Banco del club: {n} monedas', share: 'El {pct}% de lo que gana cada uno llega aquí solo. Esta semana: {n}.', give: 'Dar monedas', giveBtn: 'Dar {n}', have: 'Tienes {n}. Esta semana puedes dar {left} más.', full: 'Ya has dado el máximo de esta semana. ¡Gracias!', thanks: '¡Gracias! {n} monedas para el club.',
    givers: 'Quién más da', week: 'Esta semana', all: 'Siempre', noGivers: 'Nadie ha dado todavía. Sé el primero.', recent: 'Entradas y salidas', nothing: 'Nada todavía.', gave: '{name} ha dado', level: 'Club al nivel {n}' },
  level: { title: 'Nivel del club', opens: 'El nivel {n} abre', size: 'Más suelo: {n} × {n} casillas', walls: 'Paredes nuevas y mejores máquinas', free: 'incluido', of: '{n} de {of} monedas', up: 'Subir al nivel {n}', leaders: 'Un líder o colíder puede subir el nivel.', top: 'Nivel 10: tu club lo tiene todo.', done: '¡Tu club es de nivel {n}!' },
  shop: { title: 'Tienda del club', machines: 'Máquinas', lounge: 'Salón', decor: 'Decoración', floors: 'Suelos', owned: 'En el club', leaders: 'Los líderes y colíderes compran con el banco del club.', buyAria: 'Comprar {name} por {n} monedas', got: '{name}: ya es vuestro. Colócalo con Editar sala.', gotFloor: '{name}: píntalo con Editar sala.' },
  buff: { how: 'Tómate uno y cada km que hagas cuenta un poco más en las carreras hasta que se pase.', km: 'por km en carrera · {n} h', week: '{n} de {of} esta semana.', one: 'De uno en uno: el siguiente, cuando se pase este.', total: 'Activo ahora: {pct} por km.', on: '{pct} por km durante {n} horas', h: 'quedan {n} h', m: 'quedan {n} min',
    name: { 'gel-honey': 'Gel de miel', 'gel-beet': 'Gel de remolacha', 'gel-race': 'Gel de carrera', 'coffee-espresso': 'Espresso', 'coffee-flat-white': 'Flat white', 'coffee-cold-brew': 'Café frío' } },
  bag: { title: 'Tus cosas', closet: 'Conjuntos y equipación', items: 'Geles, botellas y material' },
  visit: { title: 'Club', about: 'Sobre {name}', home: 'Mi club', go: 'Visitar', private: 'Club privado: solo miembros.', save: 'Guardar club', unsave: 'Guardado', saved: '{name} está en tu lista', unsaved: '{name} ya no está en tu lista', list: 'Clubes guardados', friend: 'Amigo' },
  board: { title: 'Pizarra', ph: 'Deja una nota para el club', pin: 'Fijar arriba', add: 'Colgar', none: 'La pizarra está limpia. Escribe la primera nota.', remove: 'Quitar esta nota', report: 'Denunciar esta nota', reportSure: '¿Denunciar esta nota? Dejarás de verla y la revisaremos.', reported: 'Gracias, la revisaremos.' },
  say: { title: 'Di algo', q1: '¡Buen trabajo!', q2: '¿Quién entrena hoy?', q3: '¡Vamos!', q4: '¡Suerte!', q5: 'Día de descanso', q6: '¿Una partida de ajedrez?', ph: 'Díselo al club', send: 'Decir', note: 'Se ve un momento sobre tu cabeza y queda en el chat del club.' },
  start: { title: 'Salida nula', go: 'Toca para empezar', how: 'Tres luces rojas y luego verde. Toca en verde.', wait: 'Espera…', now: '¡YA!', false: '¡Salida nula!', again: 'Toca para repetir', best: 'Los más rápidos hoy', none: 'Nadie la ha corrido hoy.' },
  chess: { title: 'Ajedrez', new: 'Nueva partida', who: 'Jugar con', vs: '{name} y tú', none: 'Aún no hay partidas. Reta a alguien del club.', slow: 'Sin prisa: mueve cuando quieras. Si pasan tres días sin respuesta, puedes reclamar la victoria.',
    yours: 'Te toca', theirs: 'Esperando a {name}', watch: 'Es su partida, tú miras', check: '¡Jaque! Te toca', turnTag: 'Te toca', promo: 'Tu peón se convierte en', resign: 'Rendirse', resignSure: '¿Abandonar esta partida?', askDraw: 'Ofrecer tablas', takeDraw: 'Aceptar tablas', offered: 'Has ofrecido tablas a {name}.', time: 'Reclamar la victoria',
    won: 'Has ganado: {why}', lost: 'Has perdido: {why}', draw: 'Tablas: {why}', wonBy: 'Gana {name}: {why}', white: 'blanco', black: 'negro',
    how: { mate: 'jaque mate', stalemate: 'ahogado', resign: 'abandono', agreed: 'de acuerdo', time: 'sin tiempo', repetition: 'posición repetida tres veces', fifty: 'cincuenta jugadas sin avances', material: 'piezas insuficientes' },
    man: { p: 'peón', n: 'caballo', b: 'alfil', r: 'torre', q: 'dama', k: 'rey' } },
};

// 16 dic: un entreno cuenta si está grabado, lo grabe quien lo grabe (0085); sin obreros ni base propia
Object.assign(es.ch, { ruleLine: '{what}, {when}, solo entrenos grabados · {pay}' });
Object.assign(es.chx, { honest: 'Solo monedas: ni se compran ni se cobran. Solo cuentan los entrenos grabados, nunca en un día de descanso planeado, nunca gimnasio.' });
Object.assign(es.chx.term, { strava: 'Solo cuentan los entrenos grabados con reloj, móvil o Strava: nunca escritos a mano, nunca en un día de descanso planeado, nunca gimnasio.' });
Object.assign(es.chx.err, { verified: 'Para apostar necesitas 6 entrenos grabados en los últimos 30 días.' });
Object.assign(es.ranked, { honest: 'Solo cuentan los entrenos grabados: el XP que dan, o los días que entrenas. Todos cuentan a la misma intensidad. Sin potenciadores ni equipo.' });
Object.assign(es.ranked.rule.strava, { d: 'De tus entrenos grabados.' });
Object.assign(es.ranked.fine, { times: 'Cuenta tu tramo más rápido sobre la distancia, medido por tu reloj o Strava. El extra necesita un rival que también haya entrenado.' });
Object.assign(es.ranked.no, { verified: 'Puedes apostar tras 6 entrenos grabados en 30 días. Buscar partida ya está abierto para ti.' });
Object.assign(es.ui.wd, { stravaBonus: 'Grabado +10 %' }); Object.assign(es.xp, { verified: 'Entreno grabado: +10 % de XP' });
Object.assign(es.gear, { invNoStash: 'Aún no hay nada. Los cofres y la tienda lo llenan.' });
Object.assign(es.loop.base, { back: 'Ir a tu club' });
Object.assign(es.drill.away, { swim: 'Tu atleta está nadando en el club', bike: 'Tu atleta está rodando en el club', run: 'Tu atleta está corriendo en el club' });
es.club.invite = { t: 'Entrena en equipo', d: 'Una sede que construís juntos y una carrera contra otro club cada fin de semana.', btn: 'Inicia sesión para buscar club' };
