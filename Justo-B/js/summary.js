function actualizarEstadoGeneral(){

    const actual = document.getElementById("mesActual").selectedIndex;
    const anterior = document.getElementById("mesComparacion").selectedIndex;

    const cubiertos =
        datosDashboard.indicadores["Cubiertos"][actual];

    const cubiertosAnterior =
        datosDashboard.indicadores["Cubiertos"][anterior];

    if(cubiertos >= cubiertosAnterior){

        document.querySelector(".estado-icono").innerHTML="🟢";

        document.getElementById("tituloEstado").innerHTML=
        "Restaurante Saludable";

        document.getElementById("detalleEstado").innerHTML=
        "Los indicadores generales muestran una evolución positiva.";

    }else{

        document.querySelector(".estado-icono").innerHTML="🟡";

        document.getElementById("tituloEstado").innerHTML=
        "Revisar indicadores";

        document.getElementById("detalleEstado").innerHTML=
        "Se detectó una disminución respecto al período comparado.";

    }

}
function crearResumen(){

    const actual=document.getElementById("mesActual").selectedIndex;
    const anterior=document.getElementById("mesComparacion").selectedIndex;

    const resumen=[];

    function comparar(nombre,emoji){

        const a=Number(datosDashboard.indicadores[nombre][actual]);
        const b=Number(datosDashboard.indicadores[nombre][anterior]);

        if(!b)return;

        const variacion=((a-b)/b)*100;

        if(variacion>0){

            resumen.push(`🟢 ${emoji} ${nombre} aumentó ${variacion.toFixed(1)}%`);

        }else if(variacion<0){

            resumen.push(`🔴 ${emoji} ${nombre} disminuyó ${Math.abs(variacion).toFixed(1)}%`);

        }else{

            resumen.push(`⚪ ${emoji} ${nombre} se mantuvo estable`);

        }

    }

    comparar("Cubiertos","👥");
    comparar("Delivery","🛵");
    comparar("Pedido Ya","📱");
    comparar("Menú Ejecutivo","🍽️");

    document.getElementById("resumenEjecutivo").innerHTML=
    resumen.map(x=>`<div class="resumen-item">${x}</div>`).join("");

}
function crearHighlights(){

    const contenedor = document.getElementById("highlights");

    const cubiertos = obtenerMaximo("Cubiertos");
    const delivery = obtenerMaximo("Delivery");
    const menu = obtenerMaximo("Menú Ejecutivo");
    const aumento = obtenerMaximo("Aumento de Carta %");
    const pedidos = obtenerMaximo("Pedido Ya");

    contenedor.innerHTML = `

        <div class="highlight">

            <h3>🏆 Mayor cantidad de Cubiertos</h3>

            <h2>${cubiertos.valor}</h2>

            <p>${cubiertos.mes}</p>

        </div>

        <div class="highlight">

            <h3>🛵 Récord Delivery</h3>

            <h2>${delivery.valor}</h2>

            <p>${delivery.mes}</p>

        </div>
       
        <div class="highlight">

            <h3>🍽 Récord Menú Ejecutivo</h3>

            <h2>${menu.valor}</h2>

            <p>${menu.mes}</p>

        </div>

        <div class="highlight">

            <h3>📈 Mayor aumento de Carta</h3>

            <h2>${aumento.valor}</h2>

            <p>${aumento.mes}</p>

        </div>
        <div class="highlight">

        <h3>📱 Récord PedidosYa</h3>

        <h2>${pedidos.valor}</h2>

        <p>${pedidos.mes}</p>

    </div>
        

    `;

}