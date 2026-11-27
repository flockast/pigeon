<script setup lang="ts">
import { RouterView } from 'vue-router';
import { useSocketSession } from '@processes/session';
import { useSocketEvents } from '@processes/messaging';

useSocketSession();
useSocketEvents();
</script>

<template>
  <RouterView />
</template>
