Source: https://developers.google.com/workspace/gmail/api/auth/scopes
Title: Choose Gmail API scopes  |  Google for Developers
Fetched: 2026-10-31T07:01:27.215Z

[Skip to main content](https://developers.google.com/workspace/gmail/api/auth/scopes#main-content)

[![Google Workspace](https://www.gstatic.com/images/branding/productlogos/googleg_gradient/v1/16px.svg)](https://developers.google.com/workspace)

- [GoogleWorkspace](https://developers.google.com/workspace)

`/`

Language

- [English](https://developers.google.com/workspace/gmail/api/auth/scopes)
- [Deutsch](https://developers.google.com/workspace/gmail/api/auth/scopes?hl=de)
- [Español](https://developers.google.com/workspace/gmail/api/auth/scopes?hl=es)
- [Español – América Latina](https://developers.google.com/workspace/gmail/api/auth/scopes?hl=es-419)
- [Français](https://developers.google.com/workspace/gmail/api/auth/scopes?hl=fr)
- [Indonesia](https://developers.google.com/workspace/gmail/api/auth/scopes?hl=id)
- [Italiano](https://developers.google.com/workspace/gmail/api/auth/scopes?hl=it)
- [Polski](https://developers.google.com/workspace/gmail/api/auth/scopes?hl=pl)
- [Português – Brasil](https://developers.google.com/workspace/gmail/api/auth/scopes?hl=pt-br)
- [Tiếng Việt](https://developers.google.com/workspace/gmail/api/auth/scopes?hl=vi)
- [Türkçe](https://developers.google.com/workspace/gmail/api/auth/scopes?hl=tr)
- [Русский](https://developers.google.com/workspace/gmail/api/auth/scopes?hl=ru)
- [עברית](https://developers.google.com/workspace/gmail/api/auth/scopes?hl=he)
- [العربيّة](https://developers.google.com/workspace/gmail/api/auth/scopes?hl=ar)
- [فارسی](https://developers.google.com/workspace/gmail/api/auth/scopes?hl=fa)
- [हिंदी](https://developers.google.com/workspace/gmail/api/auth/scopes?hl=hi)
- [বাংলা](https://developers.google.com/workspace/gmail/api/auth/scopes?hl=bn)
- [ภาษาไทย](https://developers.google.com/workspace/gmail/api/auth/scopes?hl=th)
- [中文 – 简体](https://developers.google.com/workspace/gmail/api/auth/scopes?hl=zh-cn)
- [中文 – 繁體](https://developers.google.com/workspace/gmail/api/auth/scopes?hl=zh-tw)
- [日本語](https://developers.google.com/workspace/gmail/api/auth/scopes?hl=ja)
- [한국어](https://developers.google.com/workspace/gmail/api/auth/scopes?hl=ko)

[Sign in](https://developers.google.com/_d/signin?continue=https%3A%2F%2Fdevelopers.google.com%2Fworkspace%2Fgmail%2Fapi%2Fauth%2Fscopes&prompt=select_account)

- [Gmail](https://developers.google.com/workspace/gmail)

- On this page
- [Configure OAuth 2.0 for authorization](https://developers.google.com/workspace/gmail/api/auth/scopes#configure-oauth)
- [Gmail API scopes](https://developers.google.com/workspace/gmail/api/auth/scopes#gmail-scopes)
  - [Non-sensitive scopes](https://developers.google.com/workspace/gmail/api/auth/scopes#nonsensitive-scopes)
  - [Sensitive scopes](https://developers.google.com/workspace/gmail/api/auth/scopes#sensitive-scopes)
  - [Restricted scopes](https://developers.google.com/workspace/gmail/api/auth/scopes#restricted-scopes)
- [OAuth verification](https://developers.google.com/workspace/gmail/api/auth/scopes#oauth-verification)

- [Home](https://developers.google.com/)
- [Google Workspace](https://developers.google.com/workspace)
- [Gmail](https://developers.google.com/workspace/gmail)
- [Guides](https://developers.google.com/workspace/gmail/api/guides)

Was this helpful?



 Send feedback



# Choose Gmail API scopes    Stay organized with collections      Save and categorize content based on your preferences.

- On this page
- [Configure OAuth 2.0 for authorization](https://developers.google.com/workspace/gmail/api/auth/scopes#configure-oauth)
- [Gmail API scopes](https://developers.google.com/workspace/gmail/api/auth/scopes#gmail-scopes)
  - [Non-sensitive scopes](https://developers.google.com/workspace/gmail/api/auth/scopes#nonsensitive-scopes)
  - [Sensitive scopes](https://developers.google.com/workspace/gmail/api/auth/scopes#sensitive-scopes)
  - [Restricted scopes](https://developers.google.com/workspace/gmail/api/auth/scopes#restricted-scopes)
- [OAuth verification](https://developers.google.com/workspace/gmail/api/auth/scopes#oauth-verification)

This document contains Gmail API-specific authorization and
authentication information. Before reading this document, be sure to read the
Google Workspace's general authentication and authorization information at
[Learn about authentication and authorization](https://developers.google.com/workspace/guides/auth-overview).

## Configure OAuth 2.0 for authorization

[Configure the OAuth consent screen and choose scopes](https://developers.google.com/workspace/guides/configure-oauth-consent)
to define what information is displayed to users and app reviewers, and register
your app so that you can publish it later.

## Gmail API scopes

To define the level of access granted to your app, you need to identify and
declare _authorization scopes_. An authorization scope is an OAuth 2.0 URI string
that contains the Google Workspace app name, what kind of data it accesses, and
the level of access. Scopes are your app's requests to work with Google Workspace data, including
users' Google Account data.

When your app is installed, a user is asked to validate the scopes used
by the app. Generally, you should choose the most narrowly focused scope
possible and avoid requesting scopes that your app doesn't require. Users more
readily grant access to limited, clearly described scopes.

Whenever possible, use non-sensitive scopes to narrow access to only the
specific features needed by an app.

### Non-sensitive scopes

The following Gmail API scopes are recommended for most use cases:

| Scope code | Description |
| --- | --- |
| `https://www.googleapis.com/auth/gmail.addons.current.action.compose` | Manage drafts and send emails when you interact with the Google Workspace add-on. |
| `https://www.googleapis.com/auth/gmail.addons.current.message.action` | View your email messages when you interact with the add-on. |
| `https://www.googleapis.com/auth/gmail.labels` | See and edit your email labels. |

### Sensitive scopes

| Scope code | Description |
| --- | --- |
| `https://www.googleapis.com/auth/gmail.addons.current.message.metadata` | View your email message metadata when the add-on is running. |
| `https://www.googleapis.com/auth/gmail.addons.current.message.readonly` | View your email messages when the add-on is running. |
| `https://www.googleapis.com/auth/gmail.send` | Send email on your behalf. |

### Restricted scopes

| Scope code | Description |
| --- | --- |
| `https://mail.google.com/` | Read, compose, send, and permanently delete all your email from Gmail.<br> <br>**Note:** Request this scope only if your application needs<br> to immediately and permanently delete threads and messages, bypassing the<br> trash. You can perform all other actions using less permissive scopes. |
| `https://www.googleapis.com/auth/gmail.readonly` | View your email messages and settings. |
| `https://www.googleapis.com/auth/gmail.compose` | Manage drafts and send emails. |
| `https://www.googleapis.com/auth/gmail.insert` | Add emails into your Gmail mailbox. |
| `https://www.googleapis.com/auth/gmail.modify` | Read, compose, and send emails from your Gmail account. This scope<br> does not allow immediate, permanent deletion of threads and messages,<br> bypassing the trash. |
| `https://www.googleapis.com/auth/gmail.metadata` | View your email message metadata such as labels and headers, but not<br> the email body. |
| `https://www.googleapis.com/auth/gmail.settings.basic` | See, edit, create, or change your email settings and filters in Gmail. |
| `https://www.googleapis.com/auth/gmail.settings.sharing` | Manage your sensitive mail settings, including who can manage your mail.<br> <br>**Note:** Operations guarded by this scope are restricted to<br> administrative use only. They are only available to Google Workspace<br> customers using a service account with domain-wide delegation. |

The scopes in the preceding tables indicate their sensitivity, according to the
following definitions:

- **Non-sensitive**: These scopes provide the smallest scope of authorization
and only require basic [OAuth App\\
Verification](https://support.google.com/cloud/answer/13463073). For more
information, see [Verification\\
requirements](https://support.google.com/cloud/answer/13464321).

- **Sensitive**: These scopes provide access to specific Google user data that
users authorize for your app. They require additional [OAuth App\\
Verification](https://support.google.com/cloud/answer/13463073). For more
information, see [Sensitive and Restricted Scope\\
Requirements](https://support.google.com/cloud/answer/13464321#ss-rs-requirements).

- **Restricted**: These scopes provide wide access to Google user data and
require restricted scope [OAuth App\\
Verification](https://support.google.com/cloud/answer/13463073). For more
information, see [Google API Services User Data\\
Policy](https://developers.google.com/terms/api-services-user-data-policy) and [Additional Requirements\\
for Specific API\\
Scopes](https://developers.google.com/terms/api-services-user-data-policy#additional-requirements-for-specific-api-scopes).

If you store restricted scope data on servers (or transmit), then you must
go through a security assessment.


For more information about what governs your use of and access to the
Gmail API when you request access to user data, see the
[Google Workspace user data and developer policy](https://developers.google.com/workspace/workspace-api-user-data-developer-policy).

If your app requires access to any other Google APIs, you can add those scopes
as well. For more information about Google API scopes, see [Using OAuth 2.0 to\\
Access Google APIs](https://developers.google.com/identity/protocols/oauth2).

For more information about specific OAuth 2.0 scopes, see [OAuth 2.0 Scopes for\\
Google APIs](https://developers.google.com/identity/protocols/oauth2/scopes).

## OAuth verification

Using certain sensitive OAuth scopes might require your app to complete
[Google's OAuth verification process](https://support.google.com/cloud/answer/13463073).
The [OAuth App Verification\\
FAQ](https://support.google.com/cloud/answer/13463817) can help you determine if
this is necessary and what type of verification you need.

Was this helpful?



 Send feedback



Except as otherwise noted, the content of this page is licensed under the [Creative Commons Attribution 4.0 License](https://creativecommons.org/licenses/by/4.0/), and code samples are licensed under the [Apache 2.0 License](https://www.apache.org/licenses/LICENSE-2.0). For details, see the [Google Developers Site Policies](https://developers.google.com/site-policies). Java is a registered trademark of Oracle and/or its affiliates.

Last updated 2026-09-10 UTC.


Need to tell us more?






\[\[\["Easy to understand","easyToUnderstand","thumb-up"\],\["Solved my problem","solvedMyProblem","thumb-up"\],\["Other","otherUp","thumb-up"\]\],\[\["Missing the information I need","missingTheInformationINeed","thumb-down"\],\["Too complicated / too many steps","tooComplicatedTooManySteps","thumb-down"\],\["Out of date","outOfDate","thumb-down"\],\["Samples / code issue","samplesCodeIssue","thumb-down"\],\["Other","otherDown","thumb-down"\]\],\["Last updated 2026-09-10 UTC."\],\[\],\[\]\]



Info


Chat


API


## Page info

bug\_reportfullscreenclose\_fullscreenclose

### On this page

- On this page
- [Configure OAuth 2.0 for authorization](https://developers.google.com/workspace/gmail/api/auth/scopes#configure-oauth)
- [Gmail API scopes](https://developers.google.com/workspace/gmail/api/auth/scopes#gmail-scopes)
  - [Non-sensitive scopes](https://developers.google.com/workspace/gmail/api/auth/scopes#nonsensitive-scopes)
  - [Sensitive scopes](https://developers.google.com/workspace/gmail/api/auth/scopes#sensitive-scopes)
  - [Restricted scopes](https://developers.google.com/workspace/gmail/api/auth/scopes#restricted-scopes)
- [OAuth verification](https://developers.google.com/workspace/gmail/api/auth/scopes#oauth-verification)