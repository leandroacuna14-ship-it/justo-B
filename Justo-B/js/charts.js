let graficoVentas;
let graficoPrincipal = null;

function crearGrafico(indicador){

    const ctx = document.getElementById("ventas");

    if(graficoVentas){
        graficoVentas.destroy();
    }

    graficoVentas = new Chart(ctx,{

        type:"line",

        data:{

            labels: datosDashboard.meses,

            datasets:[{

                label: indicador,

                data: datosDashboard.indicadores[indicador],

                borderWidth:3,

                tension:0.35,

                fill:false

            }]

        },

        options:{

            responsive:true,

            maintainAspectRatio:false,

            plugins:{
                legend:{
                    labels:{
                        color:"white"
                    }
                }
            },

            scales:{

                x:{
                    ticks:{color:"white"},
                    grid:{color:"#334155"}
                },

                y:{
                    ticks:{color:"white"},
                    grid:{color:"#334155"}
                }

            }

        }

    });

}