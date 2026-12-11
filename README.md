# Guía de Marca BBVA

## Identidad visual
La interfaz usa azul oscuro para el encabezado y azul claro para destacar información.
El fondo es gris muy claro y las tarjetas son blancas.

## Colores
- Azul principal: `#072146`
- Azul claro: `#1464a5`
- Fondo: `#f2f5f8`
- Texto: `#172b4d`
- Blanco: `#ffffff`

## Tipografía
Se usa Arial, una tipografía sencilla y fácil de leer.

## Componentes
- Menú con enlaces a Inicio y Cuentas.
- Bloques separados para tarjeta débito y tarjeta de crédito, con números enmascarados.
- Tarjetas para el saldo, la cuenta seleccionada y los movimientos.
- Botones para abrir, bloquear y desbloquear cuentas, además de un formulario de transferencias.

## Pantallas
- Dashboard: saludo, saldo consolidado, bloques separados de tarjeta débito y crédito, y selector de cuentas.
- Dashboard: permite elegir una cuenta de ahorros o corriente, ver su número completo, estado, saldo y sus últimos cinco movimientos.
- Cuentas: muestra los tipos, números y saldos; permite abrir cuentas de ahorros o corrientes y bloquearlas o desbloquearlas.
- Transferencias: permite mover dinero entre cuentas propias o registrar una simulación a otra cuenta, indicando banco, destinatario, número y tipo de cuenta.

## Datos de demostración
- Las dos páginas comparten las cuentas mediante `localStorage` en el mismo navegador.
- El saldo consolidado se calcula sumando los saldos de las cuentas.
- Las cuentas nuevas aparecen en ambas páginas y comienzan con saldo cero.
- Las cuentas de ejemplo están marcadas como Ahorros y Corriente; al abrir una cuenta nueva se elige su tipo.
- Las transferencias entre cuentas propias actualizan ambos saldos y agregan un movimiento a cada cuenta.
- Una transferencia a otra cuenta descuenta el saldo y registra el movimiento solo en la cuenta de origen. Es una simulación: no se envía dinero ni se verifica la cuenta externa.
- Los números y movimientos son ficticios. Esta demostración no usa un servidor bancario.

Esta versión usa datos ficticios guardados en el navegador. No ingreses datos bancarios reales.
