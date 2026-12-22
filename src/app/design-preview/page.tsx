"use client";

import { useState } from "react";
import Link from "next/link";
import { WorkspaceMotion } from "@/components/visual/WorkspaceMotion";
import {
  ArrowRight,
  CheckCircle2,
  Users,
  Layers3,
  Eye,
  EyeOff,
  Mail,
  Lock,
} from "lucide-react";

export default function DesignPreview() {
  const [visible, setVisible] = useState(false);
  const [notice, setNotice] = useState(false);
  return (
    <main className="preview-page">
      <section className="preview-story" aria-label="WorkSphere overview">
        <div className="preview-brand">
          <span className="brand-mark">
            <i />
            <i />
            <i />
            <i />
          </span>
          WorkSphere
        </div>
        <div className="preview-story-content">
          <div className="preview-kicker">PROJECT WORKSPACE</div>
          <h1>Bring your team’s work together.</h1>
          <p>Plan projects, coordinate your team, and keep every milestone in view.</p>
          <WorkspaceMotion />
          <div className="preview-features">
            <span><Layers3 size={16}/> Projects</span>
            <span><CheckCircle2 size={16}/> Tasks</span>
            <span><Users size={16}/> Teams</span>
          </div>
        </div>
        <div className="preview-foot">WorkSphere workspace</div>
      </section>
      <section className="preview-welcome">
        <div className="preview-welcome-inner">
          <div className="preview-kicker">WORKSPACE ACCESS</div>
          <h2>Welcome back</h2>
          <p>Sign in to your WorkSphere workspace.</p>
          <div className="login-fields">
            <label htmlFor="login-email">Email address</label>
            <div className="login-input">
              <Mail size={18} />
              <input id="login-email" type="email" placeholder="you@company.com" />
            </div>
            <label htmlFor="login-password">Password</label>
            <div className="login-input">
              <Lock size={18} />
              <input
                id="login-password"
                type={visible ? "text" : "password"}
                placeholder="Enter your password"
              />
              <button
                type="button"
                aria-label={visible ? "Hide password" : "Show password"}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <button
              type="button"
              className="primary-button login-submit"
              onClick={() => setNotice(true)}
            >
              Sign in <ArrowRight size={17} />
            </button>
            {notice && (
              <p role="status" className="login-notice">
                This is a design preview. Use the workspace link below to explore.
              </p>
            )}
          </div>
          <div className="preview-note">
            Preview mode · <Link href="/dashboard">Open workspace</Link>
          </div>
        </div>
      </section>
    </main>
  );
}

