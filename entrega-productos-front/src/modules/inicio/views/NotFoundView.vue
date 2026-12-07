<script setup>
import { RouterLink } from 'vue-router'
</script>

<template>
  <section class="not-found" data-test="not-found">
    <h1>Página no encontrada (404)</h1>
    <p>La ruta no existe. Revisa el menú o vuelve al inicio para continuar.</p>
    <RouterLink to="/" class="not-found__btn">Volver al inicio</RouterLink>
  </section>
</template>

<style scoped>
.not-found {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 1px 3px rgb(0 0 0 / 6%);
}

h1 {
  margin: 0;
  font-size: 1.5rem;
}

p {
  color: #4b5563;
  margin: 12px 0 20px;
}

.not-found__btn {
  display: inline-flex;
  align-items: center;
  padding: 8px 16px;
  border-radius: 8px;
  background: #2563eb;
  color: #fff;
  text-decoration: none;
  font-weight: 600;
  font-size: 0.9rem;
}
</style>
