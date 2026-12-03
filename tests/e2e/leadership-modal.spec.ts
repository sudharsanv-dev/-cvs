import { expect, test } from "@playwright/test";
import { gotoReady } from "./fixtures/ready";

test.describe("Leadership modal dialog interaction and styling consistency", () => {
  const leaders = [
    {
      id: "jeevanantham",
      name: "Jeevanantham R.",
      role: "Founder & Director",
      bioSnippet: "Jeevanantham R, the founder and director of Cloud Vantage Solutions is a lead Oracle HCM Cloud Solution Architect",
      imageName: "jeevanantham.png",
    },
    {
      id: "mahendran",
      name: "Mahendran P",
      role: "Delivery Head",
      bioSnippet: "With more than 18 years of overall IT experience in Oracle and related Technologies",
      imageName: "mahendran.png",
    },
    {
      id: "ilampooranan",
      name: "Ilampooranan C.S",
      role: "Technical Head",
      bioSnippet: "C. S. ILAMPOORANAN, who serves as technical lead forms an integral part of the Cloud Vantage Solutions team",
      imageName: "ilampooranan.png",
    },
    {
      id: "srinivas",
      name: "Srinivas A",
      role: "Sales and Marketing Specialist",
      bioSnippet: "Srinivas A, our dedicated Sales and Marketing Specialist is driven by a profound passion",
      imageName: "srinivas.png",
    },
  ];

  // The home redesign (2026-11-27) moved leadership to /about only; the grid is no longer rendered on "/".
  for (const pagePath of ["/about"]) {
    test(`opens each leadership modal on ${pagePath} and verifies identical dimensions, profile data, close via button, escape, backdrop, and focus return`, async ({
      page,
    }, testInfo) => {
      await gotoReady(page, pagePath);

      const isMobile = testInfo.project.name.includes("mobile");

      // Locate the leadership section
      const section = page.locator('section[aria-labelledby="leadership-title"]');
      await expect(section).toBeVisible();
      await section.scrollIntoViewIfNeeded();

      let expectedWidth: number | null = null;
      let expectedHeight: number | null = null;

      // 1. Open each card one after another and verify dimensions & profile data
      for (const leader of leaders) {
        const readMoreBtn = page.getByRole("button", { name: `View Profile of ${leader.name}` });
        await expect(readMoreBtn).toBeVisible();

        // Click "Read more"
        await readMoreBtn.click();

        // Dialog should be open
        const dialog = page.getByRole("dialog");
        await expect(dialog).toBeVisible();
        await expect(dialog).toHaveAttribute("aria-modal", "true");
        await expect(dialog).toHaveAttribute("aria-labelledby", "leader-dialog-title");

        // Verify dimensions stability across all 4 profiles
        const box = await dialog.boundingBox();
        expect(box).not.toBeNull();
        if (box) {
          if (expectedWidth === null || expectedHeight === null) {
            expectedWidth = Math.round(box.width);
            expectedHeight = Math.round(box.height);
          } else {
            // Width and height must match across all 4 profiles (within 2px rounding)
            expect(Math.abs(Math.round(box.width) - expectedWidth)).toBeLessThanOrEqual(2);
            expect(Math.abs(Math.round(box.height) - expectedHeight)).toBeLessThanOrEqual(2);
          }
        }

        // Verify name, role, bio inside dialog
        await expect(dialog.locator("#leader-dialog-title")).toHaveText(leader.name);
        await expect(dialog.locator("#leader-dialog-role")).toHaveText(leader.role);
        await expect(dialog).toContainText(leader.bioSnippet);

        // Verify role title does not clip or cause horizontal overflow
        const roleEl = dialog.locator("#leader-dialog-role");
        const roleOverflow = await roleEl.evaluate((el) => el.scrollWidth > el.clientWidth);
        expect(roleOverflow).toBe(false);

        // Verify portrait image inside dialog
        const modalImg = dialog.locator("img").first();
        await expect(modalImg).toBeVisible();
        const src = await modalImg.getAttribute("src");
        expect(src).toContain(leader.imageName);

        // Verify LinkedIn link exists
        const linkedinLink = dialog.getByRole("link", { name: /LinkedIn/ });
        await expect(linkedinLink).toBeVisible();
        await expect(linkedinLink).toHaveAttribute("href", /linkedin\.com/);

        // Verify no horizontal overflow in the window
        const hasHorizontalScroll = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth
        );
        expect(hasHorizontalScroll).toBe(false);

        // Close via close button
        const closeBtn = dialog.getByRole("button", { name: "Close profile" });
        await expect(closeBtn).toBeVisible();
        await closeBtn.click();

        // Verify dialog closed
        await expect(dialog).not.toBeVisible();

        // Verify focus returned to the exact Read more button
        await expect(readMoreBtn).toBeFocused();
      }

      // 2. Test closing via Escape key and focus return
      const firstLeader = leaders[0];
      const firstBtn = page.getByRole("button", { name: `View Profile of ${firstLeader.name}` });
      await firstBtn.click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();

      // Press Escape
      await page.keyboard.press("Escape");
      await expect(dialog).not.toBeVisible();
      await expect(firstBtn).toBeFocused();

      // 3. Test clicking inside dialog does NOT close it
      await firstBtn.click();
      await expect(dialog).toBeVisible();
      await dialog.click(); // Click inside dialog
      await expect(dialog).toBeVisible();

      // 4. Test clicking backdrop closes it
      // Click outside the dialog
      await page.mouse.click(10, 10);
      await expect(dialog).not.toBeVisible();
      await expect(firstBtn).toBeFocused();
    });
  }
});
