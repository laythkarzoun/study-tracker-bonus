import os
import sys
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROME_BIN"))
    page = browser.new_page()
    page.goto(sys.argv[1])
    task = page.get_by_text("Review React Router", exact=True)
    expect(task).to_be_visible()
    response = page.reload()
    expect(page.get_by_role("heading", name="Web Programming", exact=True)).to_be_visible()
    expect(task).to_be_visible()
    assert response.status == 200 and page.url == sys.argv[1]
    print("Reloaded", page.url, "in Chromium. HTTP", response.status)
    print("Web Programming still displayed", page.locator("li").count(),
          "tasks, including Review React Router.")
    browser.close()
