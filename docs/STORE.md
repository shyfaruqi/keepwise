# Windows Store packaging

Keepwise embeds the exported web app in the Tauri executable. It runs offline with the system WebView2 runtime. No hosted website is required. This package does not bundle a fixed WebView2 runtime. Test on a clean Windows machine with WebView2 before submission.

The Windows build produces an unsigned x64 MSIX alongside the existing installers. Without configuration, CI uses Keepwise.Test for validation only. Never submit the test package.

1. Reserve the product in the publisher's own Microsoft Partner Center account.
2. Copy Package/Identity/Name, Package/Identity/Publisher and Package/Properties/PublisherDisplayName from Product identity to the GitHub Actions repository variables STORE_IDENTITY, STORE_PUBLISHER and STORE_DISPLAY_NAME respectively. These are manifest values, not sign-in credentials.
3. Set a new four-part version ending in zero in packaging/windows.ps1 for each Store release. Run Build apps and download the Windows artifact.
4. Verify the identity, run the Windows App Certification Kit and explain the runFullTrust capability for the packaged desktop process. Check install, upgrades, data retention, offline restart and file pickers before uploading. The workflow does not publish or sign. Local sideload testing requires separate signing with a trusted matching certificate.

For a local build with the Windows SDK and Rust installed, run npm ci, npm run desktop:build and then ./packaging/windows.ps1 with the environment variables above. Use -TestIdentity only for a local packaging check.

[Microsoft packaging instructions](https://learn.microsoft.com/en-us/windows/msix/desktop/desktop-to-uwp-manual-conversion)
