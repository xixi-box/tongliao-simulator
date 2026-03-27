import { createApp } from 'vue'
import './style.css'
import App from './App.vue'

// Phase 25: ECharts 地图引擎初始化
import * as echarts from 'echarts'
import worldGeoJson from './assets/world.json'

// 注册世界地图
echarts.registerMap('world', worldGeoJson)

createApp(App).mount('#app')
