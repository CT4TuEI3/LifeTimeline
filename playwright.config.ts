import {defineConfig} from '@playwright/test'
export default defineConfig({testDir:'./e2e',use:{baseURL:'http://127.0.0.1:4173',viewport:{width:1440,height:900},launchOptions:{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}},webServer:{command:'npm run preview -- --host 127.0.0.1',url:'http://127.0.0.1:4173',reuseExistingServer:true}})
