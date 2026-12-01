document.addEventListener("DOMContentLoaded", iniciarCalendario);
// ============================================================
// CONFIGURACIÓN
// ============================================================
const GRUPO_WHATSAPP =
    "https://chat.whatsapp.com/IvI6oayIIoEJ8Wn7EWQxO0?s=cl&p=i&mlu=0";
// ============================================================
// FUENTE MAESTRA DE DATOS
// ============================================================
const FUENTE_FAMILIA =
    "https://fafutiscuenca.github.io/Familia-Cuenca/data/familia.json";
// ============================================================
// VARIABLES GLOBALES
// ============================================================
let cumpleañosFamilia = [];
let fechaCalendario = new Date();
let estadisticasFamilia = null;
// ============================================================
// VALIDACIÓN DE ESTATUS
// ============================================================
function esFinado(cumpleaños) {
    return cumpleaños &&
        String(cumpleaños.estatus || "").trim().toLowerCase() === "finado";
}
// ============================================================
// NOMBRES DE LOS MESES
// ============================================================

const nombresMeses = [
    "Enero",
    "Febrero",
    "Marzo",
    "Abril",
    "Mayo",
    "Junio",
    "Julio",
    "Agosto",
    "Septiembre",
    "Octubre",
    "Noviembre",
    "Diciembre"
];


// ============================================================
// INICIAR CALENDARIO
// ============================================================

function iniciarCalendario() {

    const calendario =
        document.getElementById("calendario");

    if (!calendario) {

        console.error(
            "No se encontró el calendario."
        );

        return;
    }

    cargarCumpleaños();

    inicializarMensajeDelMes();
}


// ============================================================
// CARGAR FAMILIA.JSON
// ============================================================

function cargarCumpleaños() {

    fetch(FUENTE_FAMILIA)

        .then(response => {

            if (!response.ok) {

                throw new Error(
                    `No se pudo cargar familia.json. Código HTTP: ${response.status}`
                );

            }

            return response.json();

        })

        .then(data => {

            if (!Array.isArray(data)) {

                throw new Error(
                    "familia.json debe contener una lista de integrantes."
                );

            }


            // ====================================================
            // VALIDAR REGISTROS
            // ====================================================

            cumpleañosFamilia =
                data.filter(cumpleaños => {

                    if (
                        !cumpleaños.nombre ||
                        !cumpleaños.fecha
                    ) {

                        console.warn(
                            "Registro incompleto:",
                            cumpleaños
                        );

                        return false;

                    }


                    if (
                        !esFechaValida(
                            cumpleaños.fecha
                        )
                    ) {

                        console.warn(
                            `Fecha inválida para ${cumpleaños.nombre}: ${cumpleaños.fecha}`
                        );

                        return false;

                    }


                    return true;

                });


            // ====================================================
            // MOSTRAR CALENDARIO
            // ====================================================

            mostrarCalendario();


            // ====================================================
            // REVISAR CUMPLEAÑOS DE HOY
            // ====================================================

            mostrarCumpleanosDeHoy();


            // ====================================================
            // CALCULAR ESTADÍSTICAS
            // ====================================================

            estadisticasFamilia = calcularEstadisticas();

            mostrarEstadisticas();

            inicializarListaCumpleanos();


            // ====================================================
            // CONSOLA - INEGI CUENCA
            // ====================================================

            console.log(
                "========================================"
            );

            console.log(
                "        INEGI CUENCA"
            );

            console.log(
                "  Estadísticas de la Familia Cuenca"
            );

            console.log(
                "========================================"
            );

            console.log(
                "Total:",
                estadisticasFamilia.total
            );

            console.log(
                "Mujeres:",
                estadisticasFamilia.mujeres
            );

            console.log(
                "Hombres:",
                estadisticasFamilia.hombres
            );

            console.log(
                "Vivos:",
                estadisticasFamilia.vivos
            );

            console.log(
                "Finados:",
                estadisticasFamilia.finados
            );

            console.log(
                "Por mes:",
                estadisticasFamilia.porMes
            );

            console.log(
                "Por país:",
                estadisticasFamilia.porPais
            );

            console.log(
                "Por estado:",
                estadisticasFamilia.porEstado
            );

            console.log(
                "Por ciudad:",
                estadisticasFamilia.porCiudad
            );

            console.log(
                "Fechas compartidas:",
                obtenerFechasCompartidas(
                    estadisticasFamilia
                )
            );

            console.log(
                "Mes con más cumpleaños:",
                obtenerMesMayor(
                    estadisticasFamilia
                )
            );

            console.log(
                "========================================"
            );

        })

        .catch(error => {

            console.error(
                "Error al cargar los cumpleaños:",
                error
            );

            mostrarError(error);

        });

}


// ============================================================
// ESTADÍSTICAS — INEGI CUENCA
// ============================================================

function calcularEstadisticas() {

    const datos = cumpleañosFamilia;

    const estadisticas = {
        total: datos.length,

        mujeres: datos.filter(
            persona =>
                String(persona.genero || "").trim().toUpperCase() === "F"
        ).length,

        hombres: datos.filter(
            persona =>
                String(persona.genero || "").trim().toUpperCase() === "M"
        ).length,

        vivos: datos.filter(
            persona =>
                String(persona.estatus || "").trim().toLowerCase() === "vivo"
        ).length,

        finados: datos.filter(esFinado).length,

        porMes: Array(12).fill(0),

        porPais: {},

        porEstado: {},

        porCiudad: {},

        geografia: {},

        fechasCompartidas: {}
    };

    datos.forEach(persona => {

        // ================================================
        // CUMPLEAÑOS POR MES: formato DD-MM
        // ================================================

        const partes = String(persona.fecha || "").split("-");
        const mes = parseInt(partes[1], 10);

        if (mes >= 1 && mes <= 12) {
            estadisticas.porMes[mes - 1]++;
        }

        // ================================================
        // NORMALIZAR PAÍS Y CIUDAD
        // ================================================

        const pais =
            String(persona.pais || "").trim() ||
            "País no especificado";

        const ciudad =
            String(persona.ciudad || "").trim() ||
            "Ciudad no especificada";

        // ================================================
        // AGRUPACIÓN JERÁRQUICA: PAÍS > CIUDAD
        // Cada registro se cuenta una sola vez.
        // ================================================

        if (!estadisticas.geografia[pais]) {
            estadisticas.geografia[pais] = {
                total: 0,
                ciudades: {}
            };
        }

        estadisticas.geografia[pais].total++;

        estadisticas.geografia[pais].ciudades[ciudad] =
            (estadisticas.geografia[pais].ciudades[ciudad] || 0) + 1;

        // ================================================
        // CONSERVAR ESTADÍSTICAS EXISTENTES
        // ================================================

        estadisticas.porPais[pais] =
            (estadisticas.porPais[pais] || 0) + 1;

        if (persona.estado) {
            const estado = String(persona.estado).trim();
            estadisticas.porEstado[estado] =
                (estadisticas.porEstado[estado] || 0) + 1;
        }

        if (persona.ciudad) {
            estadisticas.porCiudad[ciudad] =
                (estadisticas.porCiudad[ciudad] || 0) + 1;
        }

        // ================================================
        // FECHAS COMPARTIDAS
        // ================================================

        const fecha = persona.fecha;

        if (!estadisticas.fechasCompartidas[fecha]) {
            estadisticas.fechasCompartidas[fecha] = [];
        }

        estadisticas.fechasCompartidas[fecha].push(persona.nombre);
    });

    return estadisticas;
}
// ============================================================
// OBTENER MES CON MÁS CUMPLEAÑOS
// ============================================================

function obtenerMesMayor(estadisticas) {

    let indiceMesMayor = -1;
    let cantidadMayor = 0;

    estadisticas.porMes.forEach((cantidad, indice) => {

        if (cantidad > cantidadMayor) {
            cantidadMayor = cantidad;
            indiceMesMayor = indice;
        }

    });

    return {

        mes: indiceMesMayor,

        nombreMes:
            indiceMesMayor >= 0
                ? nombresMeses[indiceMesMayor]
                : "",

        cantidad: cantidadMayor

    };

}

// ============================================================
// OBTENER FECHAS COMPARTIDAS
// ============================================================

function obtenerFechasCompartidas(
    estadisticas
) {

    return Object.entries(
        estadisticas.fechasCompartidas
    )

        .filter(
            ([fecha, personas]) =>
                personas.length > 1
        )

        .map(
            ([fecha, personas]) => ({

                fecha:
                    fecha,

                personas:
                    personas

            })
        );

}


// ============================================================
// MOSTRAR CALENDARIO DEL MES
// ============================================================

function mostrarCalendario() {

    const cuerpo =
        document.getElementById(
            "cuerpoCalendario"
        );

    const titulo =
        document.getElementById(
            "mesActual"
        );


    if (
        !cuerpo ||
        !titulo
    ) {

        console.error(
            "No se encontraron los elementos del calendario."
        );

        return;

    }


    // ========================================================
    // LIMPIAR CALENDARIO
    // ========================================================

    cuerpo.innerHTML =
        "";


    const año =
        fechaCalendario.getFullYear();

    const mes =
        fechaCalendario.getMonth();


    // ========================================================
    // TÍTULO
    // ========================================================

    titulo.textContent =
        `${nombresMeses[mes]} ${año}`;

    actualizarBotonMensajeDelMes();
    
    // ========================================================
    // PRIMER DÍA
    // ========================================================

    const primerDia =
        new Date(
            año,
            mes,
            1
        );


    // ========================================================
    // ÚLTIMO DÍA
    // ========================================================

    const ultimoDia =
        new Date(
            año,
            mes + 1,
            0
        );


    const diasMes =
        ultimoDia.getDate();


    // ========================================================
    // DÍA DE LA SEMANA
    //
    // JavaScript:
    // Domingo = 0
    // Lunes = 1
    //
    // Nosotros:
    // Lunes = 0
    // Domingo = 6
    // ========================================================

    let primerDiaSemana =
        primerDia.getDay();


    primerDiaSemana =
        primerDiaSemana === 0
            ? 6
            : primerDiaSemana - 1;


    let fila =
        document.createElement(
            "tr"
        );


    // ========================================================
    // ESPACIOS ANTES DEL PRIMER DÍA
    // ========================================================

    for (
        let i = 0;
        i < primerDiaSemana;
        i++
    ) {

        const celda =
            document.createElement(
                "td"
            );


        celda.classList.add(
            "diaVacio"
        );


        fila.appendChild(
            celda
        );

    }


    // ========================================================
    // CREAR DÍAS
    // ========================================================

    for (
        let dia = 1;
        dia <= diasMes;
        dia++
    ) {

        const celda =
            crearCeldaDia(
                dia,
                mes + 1,
                año
            );


        fila.appendChild(
            celda
        );


        // ====================================================
        // CERRAR FILA CADA DOMINGO
        // ====================================================

        if (
            (primerDiaSemana + dia) % 7 === 0
        ) {

            cuerpo.appendChild(
                fila
            );


            fila =
                document.createElement(
                    "tr"
                );

        }

    }


    // ========================================================
    // COMPLETAR ÚLTIMA FILA
    // ========================================================

    if (
        fila.children.length > 0
    ) {

        while (
            fila.children.length < 7
        ) {

            const celda =
                document.createElement(
                    "td"
                );


            celda.classList.add(
                "diaVacio"
            );


            fila.appendChild(
                celda
            );

        }


        cuerpo.appendChild(
            fila
        );

    }

}


// ============================================================
// CREAR CELDA DE UN DÍA
// ============================================================

function crearCeldaDia(
    dia,
    mes,
    año
) {

    const celda =
        document.createElement(
            "td"
        );


    // ========================================================
    // NÚMERO DEL DÍA
    // ========================================================

    const numero =
        document.createElement(
            "span"
        );

    numero.className =
        "numeroDia";

    numero.textContent =
        dia;

    celda.appendChild(
        numero
    );


    // ========================================================
    // BUSCAR CUMPLEAÑOS
    // ========================================================

    const cumpleañosDelDia =
        cumpleañosFamilia.filter(
            cumpleaños => {

                const partes =
                    cumpleaños.fecha.split("-");

                const diaCumpleaños =
                    parseInt(
                        partes[0],
                        10
                    );

                const mesCumpleaños =
                    parseInt(
                        partes[1],
                        10
                    );

                return (
                    diaCumpleaños === dia &&
                    mesCumpleaños === mes
                );

            }
        );


    // ========================================================
    // DETECTAR SI ES HOY
    // ========================================================

    const hoy =
        new Date();

    const esHoy =
        hoy.getDate() === dia &&
        hoy.getMonth() + 1 === mes &&
        hoy.getFullYear() === año;


    // ========================================================
    // SI HAY CUMPLEAÑOS
    // ========================================================

    if (
        cumpleañosDelDia.length > 0
    ) {

        celda.classList.add(
            "tieneCumpleanos"
        );


        const indicador =
            document.createElement(
                "span"
            );

        indicador.className =
            "indicadorCumpleanos";


        cumpleañosDelDia.forEach(
            cumpleaños => {

                const nombre =
                    document.createElement(
                        "div"
                    );

                nombre.textContent =
                    `🎂 ${cumpleaños.nombre}`;


                if (
                    esFinado(cumpleaños)
                ) {

                    nombre.textContent +=
                        " 🕊️";

                    nombre.title =
                        "Familiar finado";

                }


                indicador.appendChild(
                    nombre
                );

            }
        );


        celda.appendChild(
            indicador
        );

    }


    // ========================================================
    // MARCAR EL DÍA ACTUAL
    // ========================================================

    if (
        esHoy
    ) {

        celda.classList.add(
            "hoy"
        );

    }


    // ========================================================
    // CLICK EN CUALQUIER DÍA
    //
    // IMPORTANTE:
    // ESTÁ FUERA DEL IF DE CUMPLEAÑOS
    // PARA PODER LIMPIAR EL PANEL AL HACER
    // CLICK EN UN DÍA SIN INFORMACIÓN.
    // ========================================================

    celda.addEventListener(
        "click",
        function () {

            mostrarCumpleanosSeleccionados(
                cumpleañosDelDia,
                esHoy
            );

        }
    );


    return celda;

}

// ============================================================
// MOSTRAR CUMPLEAÑOS SELECCIONADOS DEL CALENDARIO
// ============================================================

function mostrarCumpleanosSeleccionados(
    cumpleañosDelDia,
    esHoy = false
) {

    const panel =
        document.getElementById(
            "cumpleanosHoy"
        );

    const nombre =
        document.getElementById(
            "nombreCumpleanosHoy"
        );

    const mensaje =
        document.getElementById(
            "mensajeWhatsApp"
        );

    const boton =
        document.getElementById(
            "botonWhatsAppHoy"
        );


    if (
        !panel ||
        !nombre ||
        !mensaje ||
        !boton
    ) {

        return;

    }


    // ========================================================
    // LIMPIAR TODO LO ANTERIOR
    // ========================================================

    nombre.innerHTML =
        "";

    mensaje.innerHTML =
        "";

    boton.innerHTML =
        "";


    // ========================================================
    // SI NO HAY CUMPLEAÑOS
    // ========================================================

    if (
        cumpleañosDelDia.length === 0
    ) {

        panel.style.display =
            "none";

        return;

    }


    // ========================================================
    // MOSTRAR PANEL
    // ========================================================

    panel.style.display =
        "block";


    // ========================================================
    // CAMBIAR TÍTULO
    // ========================================================

    const titulo =
        panel.querySelector("h2");


    if (titulo) {

        titulo.textContent =
            esHoy
                ? "🎂 ¡CUMPLEAÑOS DE HOY! 🎉"
                : "🎉 ¡CUMPLEAÑOS DE ESTE DÍA! 🎂";

    }


    // ========================================================
    // MOSTRAR PERSONAS
    // ========================================================

    cumpleañosDelDia.forEach(
        cumpleaños => {

            const bloque =
                document.createElement(
                    "div"
                );


            bloque.style.marginBottom =
                "25px";


            const nombrePersona =
                document.createElement(
                    "div"
                );


            nombrePersona.textContent =
                `🎂 ${cumpleaños.nombre}`;


            nombrePersona.style.fontSize =
                "24px";


            nombrePersona.style.fontWeight =
                "bold";


            nombrePersona.style.color =
                "#ff4081";


            if (
                esFinado(cumpleaños)
            ) {

                nombrePersona.textContent +=
                    " 🕊️";

                nombrePersona.title =
                    "Familiar finado";

            }


            bloque.appendChild(
                nombrePersona
            );


            // ==================================================
            // FAMILIAR FINADO
            // ==================================================

            if (
                esFinado(cumpleaños)
            ) {

                const memoria =
                    document.createElement(
                        "div"
                    );


                memoria.textContent =
                    "🕊️ En memoria de nuestro familiar";


                memoria.style.marginTop =
                    "8px";


                memoria.style.color =
                    "#777";


                memoria.style.fontStyle =
                    "italic";


                bloque.appendChild(
                    memoria
                );


                nombre.appendChild(
                    bloque
                );


                return;

            }


            // ==================================================
            // BOTÓN PREPARAR FELICITACIÓN
            // ==================================================

            const botonFelicitar =
                document.createElement(
                    "button"
                );


            botonFelicitar.className =
                "btn felicitar";


            botonFelicitar.textContent =
                "💬 Preparar felicitación";


            botonFelicitar.addEventListener(
                "click",
                function () {

                    mostrarMensajeWhatsApp(
                        cumpleaños
                    );

                }
            );


            bloque.appendChild(
                botonFelicitar
            );


            nombre.appendChild(
                bloque
            );

        }
    );


    // ========================================================
    // SCROLL AL PANEL
    // ========================================================

    panel.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

}

// ============================================================
// LIMPIAR PANEL "CUMPLEAÑOS DE HOY"
// ============================================================

function limpiarCumpleanosHoy() {

    const panel =
        document.getElementById(
            "cumpleanosHoy"
        );

    const nombre =
        document.getElementById(
            "nombreCumpleanosHoy"
        );

    const mensaje =
        document.getElementById(
            "mensajeWhatsApp"
        );

    const boton =
        document.getElementById(
            "botonWhatsAppHoy"
        );


    if (nombre) {
        nombre.innerHTML = "";
    }


    if (mensaje) {
        mensaje.innerHTML = "";
    }


    if (boton) {
        boton.innerHTML = "";
    }


    if (panel) {
        panel.style.display = "none";
    }

}

// ============================================================
// MOSTRAR DETALLE DE CUMPLEAÑOS
// ============================================================

function mostrarDetalleCumpleanos(
    cumpleañosDelDia,
    esHoy = false
) {

    const contenedor =
        document.getElementById(
            "detalleCumpleanos"
        );

    const nombre =
        document.getElementById(
            "detalleNombre"
        );

    const fecha =
        document.getElementById(
            "detalleFecha"
        );

    const boton =
        document.getElementById(
            "detalleBoton"
        );


    if (
        !contenedor ||
        !nombre ||
        !fecha ||
        !boton
    ) {

        return;

    }

    // ========================================================
    // SI ESTAMOS CONSULTANDO OTRO DÍA,
    // LIMPIAR EL PANEL "CUMPLEAÑOS DE HOY"
    // ========================================================

    if (!esHoy) {

        limpiarCumpleanosHoy();

    }
    
    contenedor.style.display =
        "block";


    nombre.innerHTML =
        "";

    boton.innerHTML =
        "";


    // ========================================================
    // TÍTULO
    // ========================================================

    if (
        esHoy
    ) {

        nombre.innerHTML =
            "<strong>🎂 ¡Cumpleaños de hoy!</strong>";

    } else {

        nombre.innerHTML =
            "<strong>🎉 Cumpleaños de este día</strong>";

    }


    // ========================================================
    // FECHA
    // ========================================================

    fecha.textContent =
        "Personas que cumplen años:";


    fecha.style.margin =
        "10px 0";


    // ========================================================
    // MOSTRAR PERSONAS
    // ========================================================

    cumpleañosDelDia.forEach(
        cumpleaños => {

            const bloque =
                document.createElement(
                    "div"
                );


            bloque.style.margin =
                "12px 0";


            bloque.style.padding =
                "10px";


            bloque.style.background =
                "#fff0f5";


            bloque.style.borderRadius =
                "8px";


            const nombrePersona =
                document.createElement(
                    "div"
                );


            // =================================================
            // NOMBRE + INDICADOR VISUAL DE FINADO
            // =================================================

            nombrePersona.textContent =
                `🎂 ${cumpleaños.nombre}`;


            if (
                esFinado(cumpleaños)
            ) {

                nombrePersona.textContent +=
                    " 🕊️";

                nombrePersona.title =
                    "Familiar finado";

            }


            nombrePersona.style.fontWeight =
                "bold";


            nombrePersona.style.color =
                "#ff4081";


            nombrePersona.style.fontSize =
                "18px";


            bloque.appendChild(
                nombrePersona
            );


            // =================================================
            // AÑO
            // =================================================

            if (
                cumpleaños.anio
            ) {

                const año =
                    document.createElement(
                        "div"
                    );


                año.textContent =
                    `Año de nacimiento: ${cumpleaños.anio}`;


                año.style.fontSize =
                    "13px";


                año.style.color =
                    "#666";


                bloque.appendChild(
                    año
                );

            }


            // =================================================
            // BOTÓN DE FELICITACIÓN
            // SOLO PARA FAMILIARES VIVOS
            // =================================================

            if (
                !esFinado(cumpleaños)
            ) {

                const botonWhatsApp =
                    document.createElement(
                        "button"
                    );


                botonWhatsApp.className =
                    "btn felicitar";


                botonWhatsApp.textContent =
                    "💬 Preparar felicitación";


                botonWhatsApp.addEventListener(
                    "click",
                    function () {

                        mostrarMensajeWhatsApp(
                            cumpleaños
                        );

                    }
                );


                bloque.appendChild(
                    botonWhatsApp
                );

            }


            // =================================================
            // AGREGAR EL BLOQUE AL CONTENEDOR
            // IMPORTANTE: ESTÁ FUERA DEL IF
            // =================================================

            boton.appendChild(
                bloque
            );

        }
    );


    // ========================================================
    // LLEVAR USUARIO AL DETALLE
    // ========================================================

    contenedor.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

}


// ============================================================
// MOSTRAR CUMPLEAÑOS DE HOY
// ============================================================

function mostrarCumpleanosDeHoy() {

    const hoy = new Date();

    const dia = hoy.getDate();
    const mes = hoy.getMonth() + 1;

    // Buscar cumpleaños de hoy.
    const cumpleañosHoy = cumpleañosFamilia.filter(cumpleaños => {

        if (!cumpleaños.fecha) {
            return false;
        }

        const partes = cumpleaños.fecha.trim().split("-");

        if (partes.length !== 2) {
            return false;
        }

        const diaCumpleaños = parseInt(partes[0], 10);
        const mesCumpleaños = parseInt(partes[1], 10);

        return diaCumpleaños === dia && mesCumpleaños === mes;

    });

    console.log("Fecha de hoy:", `${dia}-${mes}`);
    console.log("Cumpleaños encontrados hoy:", cumpleañosHoy);

    const contenedor = document.getElementById("cumpleanosHoy");

    if (!contenedor) {
        console.warn("No se encontró el contenedor cumpleanosHoy.");
        return;
    }

    // Si no hay cumpleaños, ocultar la sección.
    if (cumpleañosHoy.length === 0) {
        contenedor.style.display = "none";
        return;
    }

    contenedor.style.display = "block";

    const nombre = document.getElementById("nombreCumpleanosHoy");
    const mensaje = document.getElementById("mensajeWhatsApp");
    const boton = document.getElementById("botonWhatsAppHoy");

    if (!nombre || !mensaje || !boton) {
        console.warn("No se encontraron los elementos de Cumpleaños de hoy.");
        return;
    }

    // Limpiar contenido anterior.
    nombre.innerHTML = "";
    mensaje.innerHTML = "";
    boton.innerHTML = "";

    // Mostrar cada cumpleaños.
    cumpleañosHoy.forEach(cumpleaños => {

        const bloque = document.createElement("div");
        bloque.style.marginBottom = "25px";

        const nombrePersona = document.createElement("div");

        nombrePersona.textContent = `🎂 ${cumpleaños.nombre}`;

        nombrePersona.style.fontSize = "24px";
        nombrePersona.style.fontWeight = "bold";
        nombrePersona.style.color = "#ff4081";

        // Familiar finado.
        if (esFinado(cumpleaños)) {

            nombrePersona.textContent += " 🕊️";
            nombrePersona.title = "Familiar finado";

        }

        nombre.appendChild(nombrePersona);

        // No mostrar felicitaciones a familiares finados.
        if (esFinado(cumpleaños)) {

            const memoria = document.createElement("div");

            memoria.textContent = "🕊️ En memoria de nuestro familiar";
            memoria.style.marginTop = "8px";
            memoria.style.color = "#777";
            memoria.style.fontStyle = "italic";

            nombre.appendChild(memoria);

            return;
        }

        // Botón para preparar felicitación.
        const botonFelicitar = document.createElement("button");

        botonFelicitar.className = "btn felicitar";
        botonFelicitar.textContent = "💬 Preparar felicitación";

        botonFelicitar.addEventListener("click", function () {

            mostrarMensajeWhatsApp(cumpleaños);

        });

        nombre.appendChild(botonFelicitar);

    });

    // Verificar confirmaciones existentes.
    actualizarConfirmacionHoy();

}


// ============================================================
// MENSAJES DISPONIBLES PARA FELICITACIONES DE CUMPLEAÑOS
// ============================================================

const mensajesCumpleanos = {

    tradicional: (cumpleaños) => `🎉 ¡Hoy celebramos a ${cumpleaños.nombre}! 🎂❤️

Toda la Familia Cuenca te desea un día maravilloso, lleno de alegría, salud y muchos momentos felices.

¡Feliz cumpleaños! 🥳🎈

Con cariño,
Familia Cuenca`,

    cariñoso: (cumpleaños) => `❤️ ¡Muchas felicidades, ${cumpleaños.nombre}!

En este día tan especial queremos desearte mucha salud, alegría y momentos inolvidables.

Que nunca falten los motivos para sonreír y compartir con quienes te quieren.

¡Te mandamos un abrazo enorme!

Con cariño,
Familia Cuenca`,

    divertido: (cumpleaños) => `🥳 ¡Hoy es tu día, ${cumpleaños.nombre}!

Que vengan muchos regalos, pastel, abrazos, buenos momentos y, por supuesto, ¡muchos años más para seguir celebrando juntos!

¡Pásala increíble! 🎂🎈

Con cariño,
Familia Cuenca`

};


// ============================================================
// GENERAR MENSAJE SELECCIONADO
// ============================================================

function crearMensajeCumpleanos(cumpleaños, tipo = "tradicional") {

    // No agregar 🕊️ a los mensajes de WhatsApp.

    const generarMensaje = mensajesCumpleanos[tipo];

    if (!generarMensaje) {
        return mensajesCumpleanos.tradicional(cumpleaños);
    }

    return generarMensaje(cumpleaños);

}



// ============================================================
// MOSTRAR MENSAJE DE WHATSAPP
// SELECTOR DE TRES ALTERNATIVAS
// ============================================================

function mostrarMensajeWhatsApp(cumpleaños) {

    const contenedor = document.getElementById("cumpleanosHoy");
    const nombre = document.getElementById("nombreCumpleanosHoy");
    const mensaje = document.getElementById("mensajeWhatsApp");
    const boton = document.getElementById("botonWhatsAppHoy");

    // Verificar elementos necesarios.
    if (!contenedor || !nombre || !mensaje || !boton) {
        console.error("No se encontraron los elementos para preparar la felicitación.");
        return;
    }

    // No permitir felicitaciones a familiares finados.
    if (esFinado(cumpleaños)) {
        return;
    }

    contenedor.style.display = "block";

    // Actualizar título.
    const titulo = contenedor.querySelector("h2");

    if (titulo) {
        titulo.textContent = "💌 Preparar felicitación";
    }

    // Limpiar contenido anterior.
    nombre.innerHTML = "";
    mensaje.innerHTML = "";
    boton.innerHTML = "";

    // Mostrar nombre.
    nombre.textContent = `🎂 ${cumpleaños.nombre}`;

    // ========================================================
    // SELECTOR DE MENSAJES
    // ========================================================

    const etiqueta = document.createElement("label");

    etiqueta.textContent = "Selecciona el mensaje que deseas enviar:";
    etiqueta.style.display = "block";
    etiqueta.style.fontWeight = "bold";
    etiqueta.style.marginTop = "15px";
    etiqueta.style.marginBottom = "8px";

    const selector = document.createElement("select");

    selector.id = "selectorMensajeCumpleanos";
    selector.style.width = "100%";
    selector.style.maxWidth = "450px";
    selector.style.padding = "10px";
    selector.style.borderRadius = "8px";
    selector.style.fontSize = "15px";

    const opciones = [
        {
            valor: "tradicional",
            texto: "🎉 Mensaje tradicional"
        },
        {
            valor: "cariñoso",
            texto: "❤️ Mensaje cariñoso"
        },
        {
            valor: "divertido",
            texto: "🥳 Mensaje divertido"
        }
    ];

    opciones.forEach(opcion => {

        const elemento = document.createElement("option");

        elemento.value = opcion.valor;
        elemento.textContent = opcion.texto;

        selector.appendChild(elemento);

    });

    selector.value = "tradicional";

    mensaje.appendChild(etiqueta);
    mensaje.appendChild(selector);

    // ========================================================
    // VISTA PREVIA
    // ========================================================

    const tituloVista = document.createElement("h3");

    tituloVista.textContent = "Vista previa del mensaje";
    tituloVista.style.marginTop = "18px";

    const vistaPrevia = document.createElement("div");

    vistaPrevia.id = "mensajeWhatsAppVista";
    vistaPrevia.style.whiteSpace = "pre-line";
    vistaPrevia.style.padding = "15px";
    vistaPrevia.style.marginTop = "10px";
    vistaPrevia.style.background = "#fff0f5";
    vistaPrevia.style.borderRadius = "10px";
    vistaPrevia.style.lineHeight = "1.6";

    mensaje.appendChild(tituloVista);
    mensaje.appendChild(vistaPrevia);

    // ========================================================
    // CONTENEDOR DE BOTONES
    // ========================================================

    const contenedorBotones = document.createElement("div");

    contenedorBotones.style.display = "flex";
    contenedorBotones.style.flexWrap = "wrap";
    contenedorBotones.style.gap = "10px";
    contenedorBotones.style.marginTop = "18px";

    // ========================================================
    // CREAR BOTONES DE WHATSAPP
    // ========================================================

    function crearBotonWhatsApp(tipoEnvio, textoBoton, clase) {

        const enlace = document.createElement("a");

        enlace.target = "_blank";
        enlace.rel = "noopener";
        enlace.className = clase;
        enlace.textContent = textoBoton;

        enlace.addEventListener("click", function () {

            mostrarBotonConfirmacion(cumpleaños, tipoEnvio);

        });

        contenedorBotones.appendChild(enlace);

        return enlace;
    }

    const botonGrupo = crearBotonWhatsApp(
        "grupo",
        "💬 Enviar al grupo Familia Cuenca",
        "btn whatsapp"
    );

    const botonPersonal = crearBotonWhatsApp(
        "personal",
        "👤 Enviar mensaje personal",
        "btn felicitar"
    );

    // ========================================================
    // ACTUALIZAR MENSAJE Y ENLACES
    // ========================================================

    function actualizarMensaje() {

        const tipoSeleccionado = selector.value;

        const texto = crearMensajeCumpleanos(
            cumpleaños,
            tipoSeleccionado
        );

        // Actualizar vista previa.
        vistaPrevia.textContent = texto;

        // Preparar enlace de WhatsApp.
        const url = `https://wa.me/?text=${encodeURIComponent(texto)}`;

        botonGrupo.href = url;
        botonPersonal.href = url;

    }

    // Actualizar al cambiar la selección.
    selector.addEventListener("change", actualizarMensaje);

    // Mostrar inicialmente el mensaje tradicional.
    actualizarMensaje();

    // Agregar botones.
    boton.appendChild(contenedorBotones);

    // Desplazarse hasta la felicitación.
    contenedor.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

}

// ============================================================
// MOSTRAR BOTÓN DE CONFIRMACIÓN
// ============================================================

function mostrarBotonConfirmacion(
    cumpleaños,
    tipoEnvio = "grupo"
) {

    const contenedor =
        document.getElementById(
            "mensajeConfirmacion"
        );


    if (
        !contenedor
    ) {

        return;

    }


    contenedor.style.display =
        "block";


    contenedor.innerHTML =
        "";


    const texto =
        document.createElement(
            "div"
        );


    if (
        tipoEnvio === "personal"
    ) {

        texto.textContent =
            `¿Ya enviaste el mensaje personal de ${cumpleaños.nombre}?`;

    } else {

        texto.textContent =
            `¿Ya enviaste la felicitación de ${cumpleaños.nombre} al grupo Familia Cuenca?`;

    }


    texto.style.marginBottom =
        "10px";


    const boton =
        document.createElement(
            "button"
        );


    boton.className =
        "btn confirmar";


    boton.textContent =
        "✅ Sí, ya la envié";


    boton.addEventListener(
        "click",
        function () {

            confirmarEnvio(
                cumpleaños,
                tipoEnvio
            );

        }
    );


    contenedor.appendChild(
        texto
    );


    contenedor.appendChild(
        boton
    );


    contenedor.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

}


// ============================================================
// CONFIRMAR ENVÍO
// ============================================================

function confirmarEnvio(
    cumpleaños,
    tipoEnvio = "grupo"
) {

    const clave =
        obtenerClaveConfirmacion(
            cumpleaños,
            tipoEnvio
        );


    localStorage.setItem(
        clave,
        "true"
    );


    mostrarConfirmacionFinal(
        cumpleaños,
        tipoEnvio
    );

}


// ============================================================
// MOSTRAR CONFIRMACIÓN FINAL
// ============================================================

function mostrarConfirmacionFinal(
    cumpleaños,
    tipoEnvio = "grupo"
) {

    const contenedor =
        document.getElementById(
            "mensajeConfirmacion"
        );


    if (
        !contenedor
    ) {

        return;

    }


    contenedor.style.display =
        "block";


    if (
        tipoEnvio === "personal"
    ) {

        contenedor.innerHTML =
            `✅ ¡Perfecto! El mensaje personal de ${cumpleaños.nombre} fue confirmado como enviado.`;

    } else {

        contenedor.innerHTML =
            `✅ ¡Perfecto! La felicitación de ${cumpleaños.nombre} fue confirmada como enviada al grupo Familia Cuenca.`;

    }

}


// ============================================================
// REVISAR CONFIRMACIÓN DE HOY
// ============================================================

function actualizarConfirmacionHoy() {

    const hoy =
        new Date();


    const dia =
        String(
            hoy.getDate()
        ).padStart(
            2,
            "0"
        );


    const mes =
        String(
            hoy.getMonth() + 1
        ).padStart(
            2,
            "0"
        );


    const fecha =
        `${mes}-${dia}`;


    const cumpleañosHoy =
        cumpleañosFamilia.filter(
            cumpleaños => {

                return (
                    convertirFecha(
                        cumpleaños.fecha
                    ) === fecha
                );

            }
        );


    cumpleañosHoy.forEach(
        cumpleaños => {

            const clave =
                obtenerClaveConfirmacion(
                    cumpleaños
                );


            if (
                localStorage.getItem(
                    clave
                ) === "true"
            ) {

                mostrarConfirmacionFinal(
                    cumpleaños
                );

            }

        }
    );

}


// ============================================================
// CLAVE PARA LOCALSTORAGE
// ============================================================

function obtenerClaveConfirmacion(
    cumpleaños,
    tipoEnvio = "grupo"
) {

    const fecha =
        obtenerFechaActual();


    return (
        "cumpleanos_enviado_" +
        tipoEnvio +
        "_" +
        fecha +
        "_" +
        cumpleaños.nombre
    );

}


// ============================================================
// OBTENER FECHA ACTUAL
// FORMATO: MM-DD
// ============================================================

function obtenerFechaActual() {

    const ahora =
        new Date();


    const mes =
        String(
            ahora.getMonth() + 1
        ).padStart(
            2,
            "0"
        );


    const dia =
        String(
            ahora.getDate()
        ).padStart(
            2,
            "0"
        );


    return `${mes}-${dia}`;

}


// ============================================================
// CONVERTIR FECHA
//
// familia.json:
// DD-MM
//
// Sistema interno:
// MM-DD
// ============================================================

function convertirFecha(
    fecha
) {

    if (
        typeof fecha !== "string"
    ) {

        return "";

    }


    const partes =
        fecha.split("-");


    if (
        partes.length !== 2
    ) {

        return "";

    }


    const dia =
        partes[0].padStart(
            2,
            "0"
        );


    const mes =
        partes[1].padStart(
            2,
            "0"
        );


    return `${mes}-${dia}`;

}


// ============================================================
// VALIDAR FECHA
// ============================================================

function esFechaValida(
    fecha
) {

    if (
        typeof fecha !== "string"
    ) {

        return false;

    }


    const partes =
        fecha.split("-");


    if (
        partes.length !== 2
    ) {

        return false;

    }


    const dia =
        parseInt(
            partes[0],
            10
        );


    const mes =
        parseInt(
            partes[1],
            10
        );


    if (
        isNaN(dia) ||
        isNaN(mes)
    ) {

        return false;

    }


    if (
        mes < 1 ||
        mes > 12
    ) {

        return false;

    }


    if (
        dia < 1 ||
        dia > 31
    ) {

        return false;

    }
    return true;
}

// ============================================================
// BOTONES PARA CAMBIAR DE MES
// ============================================================

document.addEventListener(
    "DOMContentLoaded",
    function () {
        const botonAnterior =
            document.getElementById(
                "mesAnterior"
            );

        const botonSiguiente =
            document.getElementById(
                "mesSiguiente"
            );

        if (
            botonAnterior
        ) {

            botonAnterior.addEventListener(
                "click",
                function () {

                    fechaCalendario.setMonth(
                        fechaCalendario.getMonth() - 1
                    );

limpiarListaCumpleanos();
                    mostrarCalendario();

                }
            );

        }


        if (
            botonSiguiente
        ) {

            botonSiguiente.addEventListener(
                "click",
                function () {

                    fechaCalendario.setMonth(
                        fechaCalendario.getMonth() + 1
                    );

limpiarListaCumpleanos();
                    mostrarCalendario();

                }
            );

        }

    }
);


// ============================================================
// MOSTRAR ERROR
// ============================================================

function mostrarError(
    error
) {

    const calendario =
        document.getElementById(
            "calendario"
        );


    if (
        !calendario
    ) {

        return;

    }


    const cuerpo =
        document.getElementById(
            "cuerpoCalendario"
        );


    if (
        cuerpo
    ) {

        cuerpo.innerHTML = `
            <tr>
                <td
                    colspan="7"
                    style="
                        color:#c62828;
                        background:#ffebee;
                        padding:20px;
                    "
                >
                    <strong>
                        ⚠️ No se pudieron cargar los cumpleaños.
                    </strong>

                    <br><br>

                    Revisa que el archivo maestro
                    <strong>familia.json</strong>
                    esté disponible en el Portal Familia Cuenca.

                    <br><br>

                    <small>
                        ${error.message}
                    </small>
                </td>
            </tr>
        `;

    }

}


// ============================================================
// MOSTRAR ESTADÍSTICAS EN LA PÁGINA
// ============================================================

function mostrarEstadisticas() {

    if (!estadisticasFamilia) {
        console.warn("No existen estadísticas para mostrar.");
        return;
    }

    mostrarEstadisticasGenerales();

    mostrarEstadisticasPorMes();

    mostrarEstadisticasGeograficas();

    mostrarMesMayor();

    mostrarFechasCompartidas();
}


// ============================================================
// ESTADÍSTICAS GENERALES
// ============================================================

function mostrarEstadisticasGenerales() {

    const total =
        document.getElementById("statTotal");

    const mujeres =
        document.getElementById("statMujeres");

    const hombres =
        document.getElementById("statHombres");

    const vivos =
        document.getElementById("statVivos");

    const finados =
        document.getElementById("statFinados");


    if (
        !total ||
        !mujeres ||
        !hombres ||
        !vivos ||
        !finados
    ) {

        console.warn(
            "No se encontraron todos los elementos de estadísticas."
        );

        return;

    }


    total.textContent =
        estadisticasFamilia.total;

    mujeres.textContent =
        estadisticasFamilia.mujeres;

    hombres.textContent =
        estadisticasFamilia.hombres;

    vivos.textContent =
        estadisticasFamilia.vivos;

    finados.textContent =
        estadisticasFamilia.finados;
}


// ============================================================
// CUMPLEAÑOS POR MES
// ============================================================

function mostrarEstadisticasPorMes() {

    const contenedor =
        document.getElementById("estadisticaPorMes");

    if (!contenedor) return;

    contenedor.innerHTML = "";

    const maximo =
        Math.max(...estadisticasFamilia.porMes);

    estadisticasFamilia.porMes.forEach((cantidad, indice) => {

        const porcentaje =
            maximo > 0
                ? (cantidad / maximo) * 100
                : 0;

        const fila = document.createElement("div");

        fila.className = "barraMes";

        fila.innerHTML = `
            <div class="barraMesNombre">
                <span>${nombresMeses[indice]}</span>
                <strong>${cantidad}</strong>
            </div>

            <div class="barraMesFondo">
                <div
                    class="barraMesValor"
                    style="width:${porcentaje}%">
                </div>
            </div>
        `;

        contenedor.appendChild(fila);
    });
}


// ============================================================
// ESTADÍSTICAS GEOGRÁFICAS
// ============================================================

function mostrarEstadisticasGeograficas() {

    const contenedor =
        document.getElementById("estadisticaPorPais");

    if (!contenedor) return;

    // Ocultar la antigua lista de estados.
    const listaEstado =
        document.getElementById("estadisticaPorEstado");

    if (listaEstado) {
        const titulo = listaEstado.previousElementSibling;

        listaEstado.style.display = "none";

        if (titulo && titulo.tagName === "H4") {
            titulo.style.display = "none";
        }
    }

    contenedor.innerHTML = "";

    const geografia = estadisticasFamilia.geografia || {};
    const paises = Object.entries(geografia)
        .sort((a, b) => b[1].total - a[1].total);

    if (paises.length === 0) {
        contenedor.innerHTML =
            "<li>Sin información geográfica disponible</li>";
        return;
    }

    paises.forEach(([pais, datosPais]) => {

        const filaPais = document.createElement("li");

        filaPais.style.display = "block";
        filaPais.style.padding = "10px 5px";
        filaPais.style.borderBottom = "1px solid #eeeeee";

        const encabezado = document.createElement("div");

        encabezado.style.display = "flex";
        encabezado.style.justifyContent = "space-between";
        encabezado.style.fontWeight = "bold";
        encabezado.style.color = "#333";

        const nombrePais = document.createElement("span");
        nombrePais.textContent = `🌎 ${pais}`;

        const totalPais = document.createElement("span");
        totalPais.className = "cantidad";
        totalPais.textContent = datosPais.total;

        encabezado.append(nombrePais, totalPais);
        filaPais.appendChild(encabezado);

        const listaCiudades = document.createElement("div");

        listaCiudades.style.marginLeft = "22px";
        listaCiudades.style.marginTop = "7px";

        const ciudades = Object.entries(datosPais.ciudades)
            .sort((a, b) => b[1] - a[1]);

        ciudades.forEach(([ciudad, cantidad]) => {

            const filaCiudad = document.createElement("div");

            filaCiudad.style.display = "flex";
            filaCiudad.style.justifyContent = "space-between";
            filaCiudad.style.gap = "10px";
            filaCiudad.style.padding = "5px 0";
            filaCiudad.style.fontSize = "13px";
            filaCiudad.style.color = "#555";

            const nombreCiudad = document.createElement("span");
            nombreCiudad.textContent = `↳ ${ciudad}`;

            const totalCiudad = document.createElement("span");
            totalCiudad.textContent = cantidad;
            totalCiudad.style.fontWeight = "bold";

            filaCiudad.append(nombreCiudad, totalCiudad);
            listaCiudades.appendChild(filaCiudad);
        });

        filaPais.appendChild(listaCiudades);
        contenedor.appendChild(filaPais);
    });

    // Total general de los registros contabilizados.
    const totalGeneral = document.createElement("li");

    totalGeneral.style.display = "flex";
    totalGeneral.style.justifyContent = "space-between";
    totalGeneral.style.padding = "12px 5px";
    totalGeneral.style.fontWeight = "bold";
    totalGeneral.style.borderTop = "2px solid #ddd";

    const etiquetaTotal = document.createElement("span");
    etiquetaTotal.textContent = "Total de familiares";

    const numeroTotal = document.createElement("span");
    numeroTotal.className = "cantidad";
    numeroTotal.textContent = estadisticasFamilia.total;

    totalGeneral.append(etiquetaTotal, numeroTotal);
    contenedor.appendChild(totalGeneral);
}


// ============================================================
// LISTA GEOGRÁFICA
// ============================================================

function mostrarListaGeografica(id, datos) {

    const contenedor =
        document.getElementById(id);

    if (!contenedor) return;

    contenedor.innerHTML = "";

    const entradas =
        Object.entries(datos);

    if (entradas.length === 0) {

        contenedor.innerHTML =
            "<li>Sin información disponible</li>";

        return;
    }

    entradas
        .sort((a, b) => b[1] - a[1])
        .forEach(([nombre, cantidad]) => {

            const elemento =
                document.createElement("li");

            elemento.innerHTML = `
                <span>${nombre}</span>
                <span class="cantidad">${cantidad}</span>
            `;

            contenedor.appendChild(elemento);
        });
}


// ============================================================
// MES CON MÁS CUMPLEAÑOS
// ============================================================

function mostrarMesMayor() {

    const resultado = obtenerMesMayor(estadisticasFamilia);

    const elemento = document.getElementById("mesMayorEstadistica");

    if (!elemento || !resultado) {
        return;
    }

    elemento.textContent =
        `${resultado.nombreMes} — ${resultado.cantidad}`;
}


// ============================================================
// FECHAS COMPARTIDAS
// ============================================================

function mostrarFechasCompartidas() {

    const contenedor =
        document.getElementById(
            "estadisticaFechasCompartidas"
        );

    if (!contenedor) return;

    contenedor.innerHTML = "";

    const fechas =
        obtenerFechasCompartidas(
            estadisticasFamilia
        );

    if (!fechas || fechas.length === 0) {

        contenedor.innerHTML =
            "<p>No hay fechas compartidas.</p>";

        return;
    }

    fechas.forEach(fecha => {

        const elemento =
            document.createElement("div");

        elemento.className =
            "fechaCompartida";

        const personas =
            cumpleañosFamilia.filter(
                persona => persona.fecha === fecha.fecha
            );

        elemento.innerHTML = `
            <strong>${formatearFechaEstadistica(fecha.fecha)}</strong>

            <div class="personasFecha">
                ${personas
                    .map(persona =>
                        persona.estatus === "Finado"
                            ? `👤 ${persona.nombre} 🕊️`
                            : `👤 ${persona.nombre}`
                    )
                    .join("<br>")}
            </div>
        `;

        contenedor.appendChild(elemento);
    });
}


// ============================================================
// FORMATEAR FECHA PARA ESTADÍSTICAS
// ============================================================

function formatearFechaEstadistica(fecha) {

    const partes = fecha.split("-");

    const dia = parseInt(partes[0], 10);

    const mes = parseInt(partes[1], 10) - 1;

    return `${dia} de ${nombresMeses[mes]}`;
}


// ============================================================
// LISTA ANUAL / MENSUAL Y EXPORTACIONES
// ============================================================


function inicializarListaCumpleanos() {
    const tipo = document.getElementById("tipoListaCumpleanos");
    const mes = document.getElementById("mesListaCumpleanos");

    if (!tipo || !mes) return;

    const botones = [
        document.getElementById("descargarListaTXT"),
        document.getElementById("descargarListaPDF"),
        document.getElementById("compartirListaWhatsApp"),
        document.getElementById("prepararListaCorreo")
    ].filter(Boolean);

    // Estado inicial: todavía no se ha elegido una opción
    tipo.value = "";
    mes.disabled = true;

    botones.forEach(boton => {
        boton.disabled = true;
    });

    tipo.addEventListener("change", () => {
        mes.disabled = tipo.value !== "mensual";

        botones.forEach(boton => {
            boton.disabled = !tipo.value;
        });

        renderizarListaCumpleanos();
    });

    mes.addEventListener("change", renderizarListaCumpleanos);

    document.getElementById("descargarListaTXT")
        ?.addEventListener("click", descargarListaTXT);

    document.getElementById("descargarListaPDF")
        ?.addEventListener("click", descargarListaPDF);

    document.getElementById("compartirListaWhatsApp")
        ?.addEventListener("click", compartirListaWhatsApp);

    document.getElementById("prepararListaCorreo")
        ?.addEventListener("click", prepararListaCorreo);

    const cont = document.getElementById("contenidoListaCumpleanos");

    if (cont) {
        cont.innerHTML =
            "<p>Selecciona una opción para consultar los cumpleaños de la familia.</p>";
    }
}

function obtenerCumpleanosLista() {
    const tipo = document.getElementById("tipoListaCumpleanos")?.value || "";

    if (!tipo) return [];

    const mesSeleccionado =
        Number(document.getElementById("mesListaCumpleanos")?.value || 0) + 1;

    return cumpleañosFamilia.filter(p => {
        const partes = String(p.fecha).split("-");
        const mes = Number(partes[1]);

        return tipo === "anual" || mes === mesSeleccionado;

    }).sort((a, b) => {
        const [da, ma] = a.fecha.split("-").map(Number);
        const [db, mb] = b.fecha.split("-").map(Number);

        return ma - mb ||
            da - db ||
            String(a.nombre).localeCompare(String(b.nombre), "es");
    });
}

function construirGruposLista() {
    const personas = obtenerCumpleanosLista();
    const grupos = [];

    personas.forEach(p => {
        const [dia, mes] = p.fecha.split("-").map(Number);
        const clave = `${mes}-${dia}`;

        let grupo = grupos.find(g => g.clave === clave);

        if (!grupo) {
            grupo = {
                clave,
                dia,
                mes,
                personas: []
            };

            grupos.push(grupo);
        }

        grupo.personas.push(p);
    });

    return grupos;
}

function textoPersonaLista(p) {
    return `${p.nombre}${esFinado(p) ? " 🕊️" : ""}`;
}

function textoFechaLista(g) {
    return `${g.dia} de ${nombresMeses[g.mes - 1]}`;
}


function renderizarListaCumpleanos() {
    const cont = document.getElementById("contenidoListaCumpleanos");

    if (!cont) return;

    // Verificar que el usuario haya seleccionado una opción
    const tipo = document.getElementById("tipoListaCumpleanos")?.value;

    if (!tipo) {
        cont.innerHTML =
            "<p>Selecciona una opción para consultar los cumpleaños de la familia.</p>";
        return;
    }

    // Obtener los grupos de cumpleaños según la selección
    const grupos = construirGruposLista();

    if (!grupos.length) {
        cont.textContent =
            "No hay cumpleaños registrados para este periodo.";
        return;
    }

    // Agrupar las fechas por mes
    const porMes = new Map();

    grupos.forEach(g => {
        if (!porMes.has(g.mes)) {
            porMes.set(g.mes, []);
        }

        porMes.get(g.mes).push(g);
    });

    // Limpiar el contenido anterior
    cont.innerHTML = "";

    // Construir la lista
    porMes.forEach((fechas, mes) => {
        const bloque = document.createElement("div");
        bloque.className = "grupoMesLista";

        const titulo = document.createElement("h3");
        titulo.textContent = nombresMeses[mes - 1];

        bloque.appendChild(titulo);

        fechas.forEach(g => {
            const fecha = document.createElement("div");
            fecha.className = "fechaLista";

            const encabezado = document.createElement("strong");
            encabezado.textContent = textoFechaLista(g);

            fecha.appendChild(encabezado);

            const ul = document.createElement("ul");

            g.personas.forEach(p => {
                const li = document.createElement("li");
                li.textContent = textoPersonaLista(p);
                ul.appendChild(li);
            });

            fecha.appendChild(ul);
            bloque.appendChild(fecha);
        });

        cont.appendChild(bloque);
    });
}

function generarTextoLista() {
    const tipo =
        document.getElementById("tipoListaCumpleanos")?.value || "anual";

    const mes =
        Number(document.getElementById("mesListaCumpleanos")?.value || 0);

    const titulo = tipo === "anual"
        ? "LISTA ANUAL DE CUMPLEAÑOS — FAMILIA CUENCA"
        : `CUMPLEAÑOS DE ${nombresMeses[mes].toUpperCase()} — FAMILIA CUENCA`;

    const lineas = [
        titulo,
        "",
        "🕊️ identifica a familiares finados",
        ""
    ];

    let mesActual = 0;

    construirGruposLista().forEach(g => {
        if (g.mes !== mesActual) {
            mesActual = g.mes;
            lineas.push(nombresMeses[g.mes - 1].toUpperCase());
        }

        lineas.push(
            `${textoFechaLista(g)}: ${g.personas.map(textoPersonaLista).join(", ")}`
        );
    });

    lineas.push(
        "",
        `Total de familiares: ${obtenerCumpleanosLista().length}`
    );

    return lineas.join("\n");
}

function descargarListaTXT() {
    const blob = new Blob(
        ["\uFEFF" + generarTextoLista()],
        { type: "text/plain;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    a.href = url;
    a.download = "cumpleanos-familia-cuenca.txt";
    a.click();

    URL.revokeObjectURL(url);
}

function descargarListaPDF() {
    document.body.classList.add("imprimirLista");

    window.print();

    setTimeout(() => {
        document.body.classList.remove("imprimirLista");
    }, 700);
}

function compartirListaWhatsApp() {
    const url =
        "https://wa.me/?text=" + encodeURIComponent(generarTextoLista());

    window.open(url, "_blank", "noopener");
}

function prepararListaCorreo() {
    const asunto =
        encodeURIComponent("Lista de cumpleaños — Familia Cuenca");

    const cuerpo =
        encodeURIComponent(generarTextoLista());

    window.location.href =
        `mailto:?subject=${asunto}&body=${cuerpo}`;
}


function limpiarListaCumpleanos() {
    const tipo = document.getElementById("tipoListaCumpleanos");
    const mes = document.getElementById("mesListaCumpleanos");
    const cont = document.getElementById("contenidoListaCumpleanos");

    if (tipo) {
        tipo.value = "";
    }

    if (mes) {
        mes.disabled = true;
    }

    if (cont) {
        cont.innerHTML =
            "<p>Selecciona una opción para consultar los cumpleaños de la familia.</p>";
    }

    [
        "descargarListaTXT",
        "descargarListaPDF",
        "compartirListaWhatsApp",
        "prepararListaCorreo"
    ].forEach(id => {
        const boton = document.getElementById(id);
        if (boton) {
            boton.disabled = true;
        }
    });
}

// ============================================================
// MENSAJE MENSUAL — FAMILIA CUENCA
// ============================================================

const mensajesDelMes = {

    0: `🎉 ¡Bienvenido, enero!

Que este nuevo año llegue lleno de esperanza,
salud, alegría y nuevas oportunidades.

Que nunca nos falten los motivos para reunirnos,
apoyarnos y disfrutar de nuestra familia.

¡Un abrazo para todos!
Con cariño, Familia Cuenca ❤️`,

    1: `❤️ ¡Feliz febrero, Familia Cuenca!

Que el cariño, la amistad y el amor
estén presentes en nuestros hogares.

Recordemos que la familia es uno de los
regalos más importantes de la vida.

¡Un abrazo con mucho cariño! ❤️`,

    2: `🌷 ¡Feliz marzo, Familia Cuenca!

Que este mes nos encuentre unidos,
con nuevos proyectos, entusiasmo
y muchas razones para compartir.

¡Que nunca se pierda la alegría
de ser parte de esta gran familia!`,

    3: `🌼 ¡Bienvenido abril!

Que la alegría y la renovación de esta temporada
nos inspiren a disfrutar cada momento,
a fortalecer nuestros lazos y a compartir
más momentos en familia.

¡Un abrazo para todos!`,

    4: `❤️ ¡Feliz mayo, Familia Cuenca!

Un mes para reconocer el cariño,
la entrega y el amor que nos une.

Que siempre tengamos tiempo para abrazarnos,
agradecernos y demostrar cuánto nos queremos.

¡Con mucho cariño!`,

    5: `☀️ ¡Feliz junio, Familia Cuenca!

Llegamos a la mitad del año.
Es un buen momento para agradecer lo vivido,
disfrutar el presente y seguir compartiendo
buenos momentos con nuestros seres queridos.

¡Un abrazo familiar!`,

    6: `🏖️ ¡Feliz julio, Familia Cuenca!

Que este verano nos regale descanso,
alegría, buenos viajes y momentos inolvidables.

Y que, estemos donde estemos,
siempre encontremos motivos para estar cerca.

¡Disfruten mucho!`,

    7: `❤️ ¡Feliz agosto, Familia Cuenca!

Nuestras raíces, nuestras historias
y nuestras tradiciones son parte de lo que somos.

Que sigamos conservando los recuerdos
y construyendo nuevas historias juntos.

¡Un abrazo para todos!`,

    8: `🇲🇽 ¡Feliz septiembre, Familia Cuenca!

Un mes para celebrar nuestras raíces,
nuestra identidad y el orgullo de pertenecer
a esta gran familia.

¡Que viva México y que viva la Familia Cuenca!`,

    9: `🍂 ¡Feliz octubre, Familia Cuenca!

Que este mes nos traiga buenos momentos,
tradiciones, convivencia y muchas sonrisas.

Sigamos haciendo de nuestra familia
un lugar de cariño y unión.

¡Un abrazo para todos!`,

    10: `🍁 ¡Feliz noviembre, Familia Cuenca!

Un mes para agradecer, recordar
y valorar a quienes forman parte de nuestra historia.

Que el cariño y los recuerdos
siempre nos mantengan unidos.

Con mucho afecto ❤️`,

    11: `🎄 ¡Feliz diciembre, Familia Cuenca!

Que la Navidad llene nuestros hogares
de paz, amor y esperanza.

Que el Año Nuevo llegue con salud,
bendiciones y nuevas oportunidades
para todos.

¡Felices fiestas y un fuerte abrazo! ❤️🎉`
};


// ============================================================
// INICIALIZAR MENSAJE MENSUAL
// ============================================================

function inicializarMensajeDelMes() {

    const boton = document.getElementById("btnMensajeDelMes");
    const botonEnviar = document.getElementById("btnEnviarMensajeMes");
    const botonCerrar = document.getElementById("btnCerrarMensajeMes");

    if (boton) {
        boton.addEventListener("click", mostrarMensajeDelMes);
    }

    if (botonEnviar) {
        botonEnviar.addEventListener("click", enviarMensajeDelMes);
    }

    if (botonCerrar) {
        botonCerrar.addEventListener("click", cerrarMensajeDelMes);
    }

    actualizarBotonMensajeDelMes();
}


// ============================================================
// ACTUALIZAR BOTÓN SEGÚN EL MES DEL CALENDARIO
// ============================================================

function actualizarBotonMensajeDelMes() {

    const boton = document.getElementById("btnMensajeDelMes");

    if (!boton) return;

    const mes = fechaCalendario.getMonth();

    boton.textContent =
        `💌 Preparar mensaje de ${nombresMeses[mes]}`;

    // Si cambiamos de mes, cerrar el panel anterior.
    cerrarMensajeDelMes();
}


// ============================================================
// MOSTRAR MENSAJE MENSUAL PARA REVISIÓN Y EDICIÓN
// ============================================================

function mostrarMensajeDelMes() {

    const mes = fechaCalendario.getMonth();

    const mensaje = mensajesDelMes[mes];

    const panel = document.getElementById("panelMensajeDelMes");
    const textarea = document.getElementById("textoMensajeDelMes");
    const titulo = document.getElementById("tituloMensajeDelMes");

    if (!panel || !textarea || !titulo) {

        console.error(
            "No se encontraron los elementos del panel del mensaje mensual. Revisa el HTML."
        );

        alert(
            "No se pudo mostrar el mensaje. Es necesario agregar el panel de edición en index.html."
        );

        return;
    }

    if (!mensaje) {

        alert("No se encontró el mensaje correspondiente a este mes.");

        return;
    }

    // Título dinámico.
    titulo.textContent =
        `💌 Mensaje de ${nombresMeses[mes]} para la Familia Cuenca`;

    // Cargar el mensaje en el área editable.
    textarea.value = mensaje;

    // Mostrar el panel.
    panel.hidden = false;

    // Desplazarse hasta el panel.
    panel.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

    textarea.focus();
}


// ============================================================
// ENVIAR MENSAJE MENSUAL A WHATSAPP
// ============================================================

function enviarMensajeDelMes() {

    const textarea =
        document.getElementById("textoMensajeDelMes");

    if (!textarea) return;

    // Obtener el texto que el usuario haya editado.
    const mensaje = textarea.value.trim();

    if (!mensaje) {

        alert("El mensaje está vacío. Escribe algo antes de compartirlo.");

        textarea.focus();

        return;
    }

    // Preparar el mensaje de WhatsApp.
    const url =
        "https://wa.me/?text=" + encodeURIComponent(mensaje);

    // Abrir WhatsApp sin salir del portal.
    window.open(
        url,
        "_blank",
        "noopener,noreferrer"
    );
}


// ============================================================
// CERRAR PANEL DEL MENSAJE MENSUAL
// ============================================================

function cerrarMensajeDelMes() {

    const panel =
        document.getElementById("panelMensajeDelMes");

    if (panel) {
        panel.hidden = true;
    }
}

