// =========================
// ANALYTICS
// =========================

function convertirNumero(valor){

    if(typeof valor === "number") return valor;

    if(!valor) return 0;

    return parseFloat(
        valor.toString()
             .replace("%","")
             .replace(",",".")
    );

}

function obtenerMaximo(indicador){

    const datos = datosDashboard.indicadores[indicador];

    let mayor = -Infinity;
    let indice = 0;

    datos.forEach((valor,i)=>{

        const numero = convertirNumero(valor);

        if(numero > mayor){

            mayor = numero;
            indice = i;

        }

    });

    return{

        valor: datos[indice],

        mes: datosDashboard.meses[indice],

        indice

    };

}

function obtenerMinimo(indicador){

    const datos = datosDashboard.indicadores[indicador];

    let menor = Infinity;
    let indice = 0;

    datos.forEach((valor,i)=>{

        const numero = convertirNumero(valor);

        if(numero < menor){

            menor = numero;
            indice = i;

        }

    });

    return{

        valor: datos[indice],

        mes: datosDashboard.meses[indice],

        indice

    };

}