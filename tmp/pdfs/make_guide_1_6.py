from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph
from xml.sax.saxutils import escape
from pathlib import Path

out=Path("output/pdf/WorkSphere_Assignments_01-06_Guide.pdf")
out.parent.mkdir(parents=True,exist_ok=True)
c=canvas.Canvas(str(out),pagesize=A4)
c.setTitle("WorkSphere Assignments 01-06 | Presentation Guide")
W,H=A4
purple="#6446D9"; dark="#27204D"; ink="#242344"; muted="#555978"; pale="#F2EFFF"
def rect(x,y,w,h,color,r=0):
    c.setFillColor(HexColor(color))
    if r: c.roundRect(x,H-y-h,w,h,r,fill=1,stroke=0)
    else: c.rect(x,H-y-h,w,h,fill=1,stroke=0)
def txt(x,y,s,size=11,font="Helvetica",color=ink):
    c.setFillColor(HexColor(color)); c.setFont(font,size); c.drawString(x,H-y-size,s)
def para(s,x,y,w=511,size=11,leading=16,color=ink):
    st=ParagraphStyle("p",fontName="Helvetica",fontSize=size,leading=leading,textColor=HexColor(color))
    p=Paragraph(escape(s),st); _,h=p.wrap(w,H); p.drawOn(c,x,H-y-h); return h
class Page:
    def __init__(self,n,title,sub):
        self.n=n
        rect(0,0,W,8,purple); txt(42,25,"WORKSPHERE  /  ASSIGNMENTS 01-06",9,"Helvetica-Bold",purple)
        txt(42,45,title,24,"Helvetica-Bold",dark)
        self.y=82+para(sub,42,82,511,10.5,15,muted)+19
    def section(self,s):
        txt(42,self.y,s,15,"Helvetica-Bold",purple); self.y+=25
    def text(self,s):
        self.y+=para(s,42,self.y)+11
    def code(self,lines):
        assert all(len(s)<=91 for s in lines),lines
        h=18+15*len(lines); rect(42,self.y,511,h,dark,8)
        for i,s in enumerate(lines):
            s=s.replace(chr(92)*2,chr(92))
            s=s.replace(chr(92)+chr(34),chr(34)).replace(chr(92)+chr(96),chr(96))
            txt(54,self.y+7+i*15,s,9,"Courier","#FFFFFF")
        self.y+=h+12
    def call(self,title,s):
        st=ParagraphStyle("m",fontName="Helvetica",fontSize=10.5,leading=15)
        h=Paragraph(escape(s),st).wrap(483,H)[1]
        rect(42,self.y,511,h+42,pale,9); rect(42,self.y+9,3,h+24,purple)
        txt(55,self.y+7,title,11,"Helvetica-Bold",purple)
        para(s,55,self.y+25,483,10.5,15)
        self.y+=h+54
    def end(self):
        assert self.y<H-44,(self.n,self.y)
        rect(42,H-35,511,1,"#DFDDF0")
        txt(42,H-28,"WorkSphere  |  Presentation guide",8,"Helvetica",muted)
        txt(W-79,H-28,f"{self.n} / 12",8,"Helvetica-Bold",purple)
        c.showPage()

p=Page(1,"WorkSphere guide","Assignments 01-06  |  Setup, code map and presentation notes")
p.section("Project overview")
p.text("WorkSphere is a project management workspace. The frontend presents projects, tasks and activity. The Node.js API connects workspace operations to PostgreSQL. Python processing and FastAPI provide reporting and analytics.")
p.section("Assignment map")
for title,desc in [
("01  Frontend","Next.js dashboard, navigation and interactive views."),
("02  Backend","Express endpoints for workspace records."),
("03  Database","PostgreSQL schema, migrations and sample data."),
("04  Access experience","Sign-in and role-specific views are the product scope. Completion is not verified."),
("05  Python processing","CSV/JSON reports, snapshots and local knowledge processing."),
("06  FastAPI analytics","Live project metrics and workload endpoints connected to reports.")]:
    p.call(title,desc)
p.end()

p=Page(2,"Start the workspace","Run each service in its own PowerShell terminal.")
p.section("Start from the repository root")
p.code([r"Set-Location C:\Users\sahoo\Desktop\tanaya_solutions"])
p.section("Terminal 1  /  Backend")
p.code(["cd backend","npm ci","npm run dev"])
p.text("Keep the backend running on port 4000. PostgreSQL must already be configured for the backend.")
p.section("Terminal 2  /  Frontend")
p.code(["npm ci","npm run dev"])
p.text("Run these commands from the root. Open http://localhost:3000 and http://localhost:3000/api-workspace.")
p.section("Terminal 3  /  Analytics")
p.code(["cd analytics",r".\.venv\Scripts\python.exe -m uvicorn worksphere_analytics.main:app --reload"])
p.text("Open http://127.0.0.1:8000/docs and http://localhost:3000/processing-reports. Setup for a new environment is on page 9.")
p.call("Demo order","Start backend, frontend and analytics. Open API workspace, then Processing Reports. Keep the three terminals running.")
p.end()

p=Page(3,"01  Frontend","Purpose  |  Present workspace information in a responsive interface.")
p.section("How it works")
p.text("Next.js App Router provides pages and layouts. React components render navigation, project metrics, task lists and dialogs. Client components handle interactive controls. The role preview switcher changes the displayed workspace view.")
p.section("Where to look")
p.text("src/app contains routes. src/components/layout contains the workspace shell. src/features/dashboard contains dashboard views and data mapping. src/app/theme.css contains shared visual styling.")
p.section("Run and check")
p.code(["npm run dev","npm test","npm run typecheck"])
p.text("Open /dashboard. Search projects, select a project and inspect task or activity sections. Preview interactions can use local sample data. Use API workspace and Processing Reports to demonstrate connected data.")
p.call("Speaking script","Assessment 01 mein maine Next.js aur React se dashboard banaya. Sidebar se pages open hote hain. Search aur dialogs se user project information dekh sakta hai.")
p.end()

p=Page(4,"02  Backend API","Purpose  |  Provide workspace data to the frontend and analytics service.")
p.section("How it works")
p.text("Express routes receive requests for organizations, teams, projects, milestones, tasks, comments and invitations. The service layer handles record operations and the repository maps records to PostgreSQL tables.")
p.section("Run and inspect")
p.code(["cd backend","npm ci","npm run dev"])
p.code(["Invoke-RestMethod http://localhost:4000/api/v1/organizations",
        "Invoke-RestMethod http://localhost:4000/api/v1/projects",
        "Invoke-RestMethod http://localhost:4000/api/v1/tasks"])
p.text("Lists return data and pagination metadata. The API workspace page lets you inspect records in the browser.")
p.section("Verify")
p.code(["npm test","npm run typecheck","npm run build"])
p.call("Speaking script","Assessment 02 mein Express API workspace records ko frontend tak bhejti hai. Projects aur tasks ke endpoints se data retrieve hota hai.")
p.end()

p=Page(5,"03  PostgreSQL","Purpose  |  Store related workspace records and maintain a repeatable schema.")
p.section("Data model")
p.text("Organizations contain projects. Projects contain milestones and tasks. Tasks can have comments and attachments. The schema also includes users, memberships, teams, team members, invitations and audit events.")
p.section("Files and setup")
p.text("SQL migrations are in backend/database/migrations. The migration runner is backend/database/migrate.mjs. Seed data is in backend/database/seed.mjs. Use your configured local database for the following commands.")
p.code(["cd backend","npm run db:migrate","npm run db:seed","npm run test:db"])
p.text("The seed command adds sample records. Use a local demonstration database. In pgAdmin, open Query Tool on the same database used by the backend.")
p.code(["SELECT * FROM public.organizations;",
        "SELECT * FROM public.projects;",
        "SELECT * FROM public.tasks;"])
p.call("Speaking script","Assessment 03 mein PostgreSQL data store karta hai. Migrations tables banati hain. PgAdmin mein organization, project aur task records dekh sakte hain.")
p.end()

p=Page(6,"04  User experience","Assessment scope and current evidence status.")
p.section("What the user sees")
p.text("The project includes a sign-in design preview and role-specific dashboard layouts for Admin, Owner, Manager, Member and Auditor. The preview illustrates how different users might navigate the workspace.")
p.section("Current status")
p.text("The project documentation marks Assessment 04 as pending. The design preview and role selector do not establish completion of the assessment. Confirm the required acceptance evidence with your reviewer before marking it complete.")
p.section("Show the visual preview")
p.text("With the frontend running, open http://localhost:3000/design-preview. The workspace sidebar also provides a role preview selector. Demonstrate the visible layouts and explain the purpose of each role view.")
p.call("Speaking script","Assessment 04 ka user experience sign-in screen aur role-wise views se explain kar sakta hoon. Abhi documented completion pending hai. Role preview demonstration ke liye hai.")
p.end()

p=Page(7,"05  Python processing","Purpose  |  Generate task reports and process workspace knowledge locally.")
p.section("Set up Python")
p.text("From the repository root, use Python 3.11 or newer. If the Python launcher is unavailable, use your installed Python executable.")
p.code(["python --version",r"python -m venv processing\.venv",
        r".\processing\.venv\Scripts\python.exe -m pip install -e \".\processing[test]\""])
p.section("Generate a sample report")
p.code([r".\processing\.venv\Scripts\python.exe -m worksphere_processing.cli report `",
        r"  --input processing/samples/task_activity_v1.csv `",
        r"  --output processing/reports/demo --as-of 2026-01-06"])
p.text("The output folder contains report.csv, report.json and tasks.jsonl. The sample date makes the example repeatable.")
p.section("Run tests")
p.code([r".\processing\.venv\Scripts\python.exe -m pytest processing/tests -q"])
p.call("Speaking script","Assessment 05 mein Python CSV input process karke project-wise CSV aur JSON reports banata hai. Completed aur overdue tasks calculate hote hain.")
p.end()

p=Page(8,"05  Live snapshots","Use the running backend to export current task data.")
p.section("Export and generate")
p.code(['$capturedAt = (Get-Date).ToUniversalTime().ToString("o")',
        r".\processing\.venv\Scripts\python.exe -m worksphere_processing.cli snapshot `",
        "  --base-url http://localhost:4000/api/v1 `",
        "  --output processing/reports/demo/live_tasks.csv `",
        "  --catalog processing/reports/demo/organizations.json `",
        "  --captured-at $capturedAt"])
p.code([r".\processing\.venv\Scripts\python.exe -m worksphere_processing.cli report `",
        "  --input processing/reports/demo/live_tasks.csv `",
        "  --output processing/reports/demo"])
p.text("Open the generated CSV in Excel or inspect report.json in an editor. The demo output folder is for inspection. The frontend uses live data or its configured saved report locations.")
p.section("Code map")
p.text("processing/src/worksphere_processing/reporting.py calculates report outputs. snapshot.py exports current API records. knowledge.py handles local document processing. The snapshot represents current states and does not reconstruct historical activity.")
p.call("Speaking script","Backend se current tasks export karke Python report generate karta hoon. CSV Excel mein open hoti hai aur JSON structured output deta hai.")
p.end()

p=Page(9,"06  FastAPI analytics","Purpose  |  Calculate live project and workload metrics.")
p.section("Setup and run")
p.text("From the root, create the environment only if it does not already exist.")
p.code(["cd analytics","python -m venv .venv",
        r".\.venv\Scripts\python.exe -m pip install -e \".[test]\"",
        r".\.venv\Scripts\python.exe -m pytest -q",
        r".\.venv\Scripts\python.exe -m uvicorn worksphere_analytics.main:app --reload"])
p.section("Inspect results")
p.text("Open http://127.0.0.1:8000/docs and expand the overview or workload endpoint. The full paths are /api/v1/analytics/overview and /api/v1/analytics/workload.")
p.code(["Invoke-RestMethod http://127.0.0.1:8000/api/v1/analytics/overview"])
p.text("Open /processing-reports in the frontend and look for FastAPI live analytics. main.py defines routes, source.py reads the workspace API and metrics.py calculates results.")
p.call("Speaking script","FastAPI project aur task data se analytics calculate karta hai. Project workload status ke hisab se dikhta hai. Employee workload ke liye assignee data chahiye.")
p.end()

p=Page(10,"Demo script  /  01-03","Suggested presentation sequence for the first three assignments.")
p.section("1  Show the dashboard")
p.text("Open the dashboard, search a project and show navigation. Say - WorkSphere ka frontend projects aur tasks ko simple interface mein present karta hai. Search se relevant project milta hai.")
p.section("2  Show the API")
p.text("Open API workspace or run the GET organizations and projects commands on page 4. Say - Express backend request receive karta hai aur workspace records return karta hai. Frontend isi data ko use karta hai.")
p.section("3  Show stored records")
p.text("Open pgAdmin Query Tool and run the SELECT queries on page 5. Say - PostgreSQL mein actual organization, project aur task records dekh sakte hain. Tables ke beech IDs se relation banta hai.")
p.call("Transition","Ab main reporting ka flow dikhaunga, jahan workspace data se project metrics calculate hote hain.")
p.end()

p=Page(11,"Demo script  /  04-06","Keep the demonstration aligned with the available evidence.")
p.section("4  Show the preview")
p.text("Open /design-preview and describe the sign-in design and role views. Say - Yeh user experience ka preview hai. Assessment 04 completion abhi verified nahi hai.")
p.section("5  Show the report files")
p.text("Run the sample report command on page 7. Open report.csv and report.json. Say - Python input ko process karke project-wise totals aur completion calculate karta hai. CSV Excel mein aur JSON application mein use ho sakti hai.")
p.section("6  Show live analytics")
p.text("Open FastAPI docs, execute overview, then open Processing Reports. Say - FastAPI current backend data se summary aur workload banata hai. Frontend par FastAPI live analytics label se source confirm hota hai.")
p.call("Finish","Maine frontend, backend, database aur reporting ka flow demonstrate kiya. Tests aur current limitations ko bhi verify karna zaroori hai.")
p.end()

p=Page(12,"Checks and common questions","Use this page for troubleshooting and evidence review.")
p.section("Common questions")
p.text("Why two backends? Node.js handles workspace records. FastAPI calculates analytics. Why is overdue zero? The source needs due dates for open tasks. Is workload per employee? Current metrics are grouped by project and status.")
p.section("Startup issues")
p.text("If port 8000 is unavailable, check whether the existing docs page opens. Otherwise run analytics on port 8001 and set WORKSPHERE_ANALYTICS_URL=http://127.0.0.1:8001 in the frontend .env.local. Restart the frontend.")
p.code([r".\.venv\Scripts\python.exe -m uvicorn worksphere_analytics.main:app --port 8001"])
p.text("Run that command from analytics. If reports show saved data, check that the backend and FastAPI are running. A 502 from analytics can indicate unavailable or incomplete workspace data.")
p.section("Evidence to collect")
p.text("Capture the dashboard, API response, pgAdmin results, generated report files, FastAPI docs and Processing Reports. Record test output for each relevant component. Keep Assessment 04 marked pending until its required evidence is available.")
p.call("Project references","See docs/phase-01.md, backend/README.md, docs/phase-03.md, docs/phase-04.md, processing/README.md and analytics/README.md.")
p.end()
c.save()
print(out.resolve())
