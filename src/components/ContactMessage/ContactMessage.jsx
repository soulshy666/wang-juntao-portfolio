import { useState } from "react";
import { SakugaButton } from "../SakugaUI/SakugaUI";
import ContactDesk from "./ContactDesk";
import "./ContactMessage.css";

const recipient = "3414884729@qq.com";

export default function ContactMessage() {
  const [writing, setWriting] = useState(false);
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState("");

  function prepareEmail(event) {
    event.preventDefault();
    const form = event.currentTarget;
    for (const field of [form.elements.sender, form.elements.message]) {
      if (!field.value.trim()) {
        field.setCustomValidity(field.name === "sender" ? "请填写你的称呼。" : "请写下你的留言。");
        field.reportValidity();
        return;
      }
    }
    const data = new FormData(form);
    const sender = data.get("sender").trim();
    const subject = `来自${sender}的作品集留言`;
    const body = `俊涛，你好！\r\n\r\n${data.get("message").trim()}\r\n\r\n${sender}\r\n回复邮箱：${data.get("reply").trim()}`;
    setDraft(`收件人：${recipient}\n主题：${subject}\n\n${body}`);
    setNotice("请在邮件应用中确认发送。");
    window.location.href = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(draft);
      setNotice("已复制收件人、主题和留言。");
    } catch {
      setNotice(`可直接将留言发送至 ${recipient}。`);
    }
  }

  function updateInput(event) {
    event.target.setCustomValidity("");
    setNotice("");
    setDraft("");
  }

  return (
    <main className="message-room">
      <div className="message-room__board">
        <section className="message-room__panel gengaPaperStage" aria-labelledby="message-room-title">
          <div className="message-room__content">
            <h1 id="message-room-title">给我留言<span aria-hidden="true">.</span></h1>
            <p className="message-room__subtitle">想聊游戏、一起做项目，或是了解我的工作？欢迎来信。</p>
            <form className="message-room__form" onSubmit={prepareEmail} onInput={updateInput}
              onFocus={(event) => setWriting(event.target.matches("input, textarea"))}
              onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setWriting(false); }}>
              <div className="message-room__field">
                <label htmlFor="message-sender">你的称呼</label>
                <input id="message-sender" name="sender" autoComplete="name" maxLength={60} required />
              </div>
              <div className="message-room__field">
                <label htmlFor="message-reply">回复邮箱</label>
                <input id="message-reply" name="reply" type="email" autoComplete="email" maxLength={254} required />
              </div>
              <div className="message-room__field">
                <label htmlFor="message-body">想聊些什么？</label>
                <textarea id="message-body" name="message" rows={1} maxLength={1200} required />
              </div>
              <div className="message-room__send">
                <SakugaButton className="message-room__submit" size="md" type="submit">
                  打开邮件草稿
                </SakugaButton>
                <button type="submit" hidden aria-hidden="true" tabIndex={-1}>打开邮件草稿</button>
              </div>
              <div className="message-room__feedback">
                <span role="status">{notice}</span>
                {draft && <SakugaButton size="sm" variant="secondary" onClick={copyDraft}>复制留言</SakugaButton>}
              </div>
            </form>
          </div>
        </section>
        <ContactDesk writing={writing} />
      </div>
    </main>
  );
}
