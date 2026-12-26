# 🎪 404 Funhouse

A small tool to test an API right in your browser. Send a request, read the answer and check that it is what you expected. Nothing to install, no account.

**🔗 Try it: https://abdullahaljubayer-101.github.io/404-funhouse-api-tester/**

![404 Funhouse](screenshots/home.png)

> New to this? An API is how apps talk to each other. An app sends a request like "give me the list of users" and gets data back. This tool lets you send such a request by hand. Click **A list of users** on the page to see one.

## ✨ What it can do

- 📮 **Send requests** with GET, POST, PUT, PATCH, DELETE and HEAD
- 🧾 **Add headers**, a token and a JSON body. It tells you when the JSON has a mistake
- 🎨 **Read the answer** in color, with the status code, time and size
- ✅ **Check the answer**: the status code, how many items a list has, or the exact JSON. If the JSON is different, it says where
- 🕘 **Open past requests again**. They are saved only in your own browser, and tokens, header values and passwords are left out
- 🎟️ **Four samples** to start with, one of them a real 404

<img src="screenshots/phone.png" alt="404 Funhouse on a phone" width="260">

## ⚠️ Good to know

- Requests go straight from your browser to the API, so the API has to allow calls from other websites (this is called CORS).
- The live page uses `https://`, and browsers block `http://` addresses there. To test an API like that, run 404 Funhouse on your own computer.

## 🚀 Run it on your computer

Download the project and open `index.html`. That's all.

## 📁 Where things are

| Place | What is there |
| --- | --- |
| `index.html` | The page |
| `css/style.css` | The look |
| `js/request.js` | Prepares and sends the request |
| `js/json.js` | Colors and compares JSON |
| `js/checks.js` | The three checks |
| `js/history.js` | Past requests, without the secrets |
| `js/app.js` | Connects the buttons with everything above |

## 🧰 Built with

HTML, CSS and plain JavaScript, no framework. The samples use [JSONPlaceholder](https://jsonplaceholder.typicode.com), a free practice API.

## 👥 Team

- **Abdullah Al Jubayer** (team leader)
- **Tansim Zannat Ridita**
- **Manzil Mahim**

## 📄 License

[MIT](LICENSE)

---

Made by **Abdullah Al Jubayer** and team · [GitHub](https://github.com/abdullahaljubayer-101) · [Portfolio](https://abdullahaljubayer.com)
