const {test,expect}=require('@playwright/test');
test.use({baseURL:process.env.PLAYWRIGHT_BASE_URL||'http://127.0.0.1:5173'});
test('local chat remains usable without cloud credentials',async({page})=>{
 await page.goto('/#chat');
 await expect(page.getByText('Cloud login is not configured. Local chat remains available.')).toBeVisible();
 await expect(page.getByRole('button',{name:'Local chat'})).toBeVisible();
 await page.getByPlaceholder('Message HIR AI...').fill('Browser smoke test');
 await expect(page.getByRole('button',{name:'Send',exact:true})).toBeEnabled();
 await page.getByRole('button',{name:'Cloud history'}).click();
 await expect(page.getByRole('heading',{name:'Cloud conversations'})).toBeVisible();
 await page.getByRole('button',{name:'Local chat'}).click();
 await expect(page.getByPlaceholder('Message HIR AI...')).toHaveValue('Browser smoke test');
});
