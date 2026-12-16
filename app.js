const MONTO_POR_DEFECTO = 20000;

let montoPrestamo = parseFloat(localStorage.getItem('montoPrestamoRD'));
if (isNaN(montoPrestamo) || montoPrestamo <= 0) {
    montoPrestamo = MONTO_POR_DEFECTO;
}

let deudaRestante = parseFloat(localStorage.getItem('deudaRestanteRD'));
if (isNaN(deudaRestante)) {
    deudaRestante = montoPrestamo;
}

let pagos = JSON.parse(localStorage.getItem('pagosPrestamoRD')) || [];

const elementoDeuda = document.getElementById('deuda-restante');
const elementoTotalPagado = document.getElementById('total-pagado');
const elementoCantidadPagos = document.getElementById('cantidad-pagos');
const barraProgreso = document.getElementById('barra-progreso');
const textoProgreso = document.getElementById('texto-progreso');
const listaPagos = document.getElementById('lista-pagos');
const inputDescripcion = document.getElementById('descripcion');
const inputMonto = document.getElementById('monto');
const inputBuscador = document.getElementById('buscador');

function formatearRD(cantidad) {
    return 'RD$ ' + cantidad.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function actualizarPantalla() {
    if (deudaRestante < 0) deudaRestante = 0;

    elementoDeuda.textContent = formatearRD(deudaRestante);

    let sumaPagada = montoPrestamo - deudaRestante;
    if (sumaPagada < 0) sumaPagada = 0;
    if (sumaPagada > montoPrestamo) sumaPagada = montoPrestamo;

    elementoTotalPagado.textContent = formatearRD(sumaPagada);
    elementoCantidadPagos.textContent = pagos.length;

    let porcentaje = montoPrestamo > 0 ? (sumaPagada / montoPrestamo) * 100 : 0;
    if (porcentaje > 100) porcentaje = 100;
    if (porcentaje < 0) porcentaje = 0;

    barraProgreso.style.width = porcentaje.toFixed(1) + '%';
    textoProgreso.textContent = `${porcentaje.toFixed(1)}% pagado de ${formatearRD(montoPrestamo)}`;

    const textoFiltro = inputBuscador.value.toLowerCase();
    listaPagos.innerHTML = '';

    const pagosFiltrados = pagos.filter(pago =>
        pago.descripcion.toLowerCase().includes(textoFiltro) ||
        pago.fecha.toLowerCase().includes(textoFiltro)
    );

    if (pagosFiltrados.length === 0) {
        listaPagos.innerHTML = '<li class="vacio">No hay pagos registrados</li>';
    } else {
        pagosFiltrados.forEach(pago => {
            const li = document.createElement('li');
            li.innerHTML = `
                <div class="detalle-movimiento">
                    <span>${pago.descripcion}</span>
                    <span class="fecha">${pago.fecha}</span>
                </div>
                <div class="derecha-movimiento">
                    <span class="monto-pagado">-${formatearRD(pago.monto)}</span>
                    <button class="btn-borrar-item" title="Eliminar pago" onclick="eliminarPago(${pago.id})">✕</button>
                </div>
            `;
            listaPagos.appendChild(li);
        });
    }

    localStorage.setItem('montoPrestamoRD', montoPrestamo);
    localStorage.setItem('deudaRestanteRD', deudaRestante);
    localStorage.setItem('pagosPrestamoRD', JSON.stringify(pagos));
}

function registrarPago() {
    const monto = parseFloat(inputMonto.value);
    let descripcion = inputDescripcion.value.trim();

    if (isNaN(monto) || monto <= 0) {
        alert('Escribe un monto de pago válido mayor a 0.');
        return;
    }

    if (monto > deudaRestante) {
        const confirmarExceso = confirm(`El pago (${formatearRD(monto)}) es mayor que la deuda restante (${formatearRD(deudaRestante)}). ¿Deseas dejar la deuda en RD$ 0.00?`);
        if (!confirmarExceso) return;
        deudaRestante = 0;
    } else {
        deudaRestante -= monto;
    }

    if (descripcion === '') {
        descripcion = `Abono / Pago #${pagos.length + 1}`;
    }

    const ahora = new Date();
    const fechaTexto = ahora.toLocaleDateString('es-DO') + ' ' + ahora.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    pagos.unshift({
        id: Date.now(),
        descripcion: descripcion,
        monto: monto,
        fecha: fechaTexto
    });

    inputDescripcion.value = '';
    inputMonto.value = '';
    actualizarPantalla();
}

function cambiarMontoPrestamo() {
    const nuevoMontoStr = prompt('Escribe el monto total del préstamo en RD$:', montoPrestamo);
    if (nuevoMontoStr === null) return;

    const nuevoMonto = parseFloat(nuevoMontoStr);
    if (isNaN(nuevoMonto) || nuevoMonto <= 0) {
        alert('Ingresa un monto válido mayor a 0.');
        return;
    }

    const totalPagadoActual = Math.max(0, montoPrestamo - deudaRestante);
    montoPrestamo = nuevoMonto;
    deudaRestante = Math.max(0, nuevoMonto - totalPagadoActual);

    actualizarPantalla();
}

function eliminarPago(id) {
    const index = pagos.findIndex(p => p.id === id);
    if (index === -1) return;

    const pago = pagos[index];
    if (!confirm(`¿Eliminar el pago "${pago.descripcion}" por ${formatearRD(pago.monto)}?`)) return;

    deudaRestante = Math.min(montoPrestamo, deudaRestante + pago.monto);
    pagos.splice(index, 1);
    actualizarPantalla();
}

function exportarExcel() {
    if (pagos.length === 0) {
        alert('No hay pagos para exportar.');
        return;
    }

    let csv = 'Fecha,Descripcion,Monto_Pagado_RD\n';
    pagos.forEach(pago => {
        const descLimpia = pago.descripcion.replace(/,/g, ' ');
        csv += `${pago.fecha},${descLimpia},-${pago.monto}\n`;
    });

    const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = 'pagos_prestamo_rd.csv';
    enlace.click();
    URL.revokeObjectURL(url);
}

function guardarCopia() {
    const datos = {
        montoPrestamo: montoPrestamo,
        deudaRestante: deudaRestante,
        pagos: pagos
    };
    const blob = new Blob([JSON.stringify(datos)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'respaldo_prestamo.json';
    a.click();
    URL.revokeObjectURL(url);
}

function restaurarCopia(evento) {
    const archivo = evento.target.files[0];
    if (!archivo) return;

    const lector = new FileReader();
    lector.onload = function(e) {
        try {
            const datos = JSON.parse(e.target.result);
            if (typeof datos.deudaRestante === 'number' && Array.isArray(datos.pagos)) {
                montoPrestamo = typeof datos.montoPrestamo === 'number' ? datos.montoPrestamo : MONTO_POR_DEFECTO;
                deudaRestante = datos.deudaRestante;
                pagos = datos.pagos;
                actualizarPantalla();
                alert('¡Respaldo del préstamo restaurado!');
            } else {
                alert('El archivo no tiene el formato correcto.');
            }
        } catch (error) {
            alert('Error al leer el archivo de respaldo.');
        }
    };
    lector.readAsText(archivo);
    evento.target.value = '';
}

function reiniciarTodo() {
    if (confirm('¿Reiniciar el préstamo a RD$ 20,000.00 y borrar el historial de pagos?')) {
        montoPrestamo = MONTO_POR_DEFECTO;
        deudaRestante = MONTO_POR_DEFECTO;
        pagos = [];
        inputBuscador.value = '';
        actualizarPantalla();
    }
}

inputMonto.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        registrarPago();
    }
});

actualizarPantalla();
