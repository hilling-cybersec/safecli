(() => {
  "use strict";

  const byId = id => document.getElementById(id);
  const form = byId("plan");
  const fields = [...form.querySelectorAll("input")];
  const phases = [
    ["wait", "Ask for approval"],
    ["resume", "Regain context"],
    ["edit", "Edit"],
    ["test", "Delivered test"],
    ["retry", "Retry"]
  ];

  // Keep integral minutes relative to today's UTC midnight until display.
  const pad = value => String(value).padStart(2, "0");
  function clock(value) {
    const day = Math.floor(value / 1440);
    const minute = value - day * 1440;
    const time = pad(Math.floor(minute / 60)) + ":" + pad(minute % 60);
    if (!day) return time;
    const unit = Math.abs(day) === 1 ? "day" : "days";
    return time + " (" + (day > 0 ? "+" : "−") + Math.abs(day) + " " + unit + ")";
  }

  function duration(minutes) {
    if (minutes < 120) return minutes + " min";
    return Math.floor(minutes / 60) + " h" + (minutes % 60 ? " " + minutes % 60 + " min" : "");
  }

  function putTime(cell, minutes) {
    const [time, offset] = clock(minutes).split(" (");
    cell.textContent = time;
    if (offset) {
      const date = document.createElement("small");
      date.className = "date";
      date.textContent = " (" + offset;
      cell.append(date);
    }
  }

  function summary(state, verdict, balance, detail) {
    document.querySelector(".board").dataset.state = state;
    byId("verdict").textContent = verdict;
    byId("balance").textContent = balance;
    byId("detail").textContent = detail;
    byId("mobileResult").textContent = balance;
  }

  function describe(plan, first, finish, total) {
    const {now, launch, edit, test, retry} = plan;
    const spare = launch - finish;
    const firstStep = test ? "The delivered test" : edit ? "The edit" : "Preparation";
    const firstDone = firstStep + " ends at " + clock(first) + ".";
    const noRetry = " No retry time is reserved.";

    if (now > launch) {
      summary("late", "Same day · UTC", "Launch passed.",
        "Today’s launch was " + duration(now - launch) + " ago. Enter a later launch time to plan for today.");
    } else if (total === 0) {
      summary("exact", "No work scheduled", duration(launch - now) + " left.",
        "All estimates are zero. Enter each step’s duration to find the latest start.");
    } else if (first > launch) {
      summary("late", "First attempt runs late", duration(-spare) + " short.",
        firstDone + " That’s " + duration(first - launch) + " after launch." + (retry ? " A retry adds " + duration(retry) + "." : noRetry));
    } else if (spare < 0) {
      summary("late", "First attempt fits", duration(-spare) + " short.",
        firstDone + " You have " + duration(launch - first) + " of the " + duration(retry) + " needed to retry.");
    } else if (spare === 0) {
      summary("exact", retry ? "One retry fits" : "First attempt fits", "Exact fit.",
        (retry ? "The retry ends at " + clock(finish) + "." : firstDone + noRetry) + " Any delay will push you past launch.");
    } else {
      summary("fits", retry ? "One retry fits" : "First attempt fits", duration(spare) + " spare.",
        (retry ? firstDone + " The retry ends at " + clock(finish) + "." : firstDone + noRetry)
        + " You can start as late as " + clock(launch - total) + ".");
    }
  }

  function timeline(plan, total, finish) {
    const {now, launch} = plan;
    const horizon = Math.max(total, launch - now);
    const rows = byId("steps");
    const bars = byId("bars");
    rows.replaceChildren();
    bars.replaceChildren();
    let latest = launch - total;

    function segment(key, minutes) {
      const block = document.createElement("div");
      block.className = key;
      block.style.setProperty("--minutes", minutes);
      bars.append(block);
    }

    for (const [key, label] of phases) {
      const length = plan[key];
      if (!length) continue;
      segment(key, length);
      const row = rows.insertRow();
      row.className = key;
      const name = document.createElement("th");
      name.scope = "row";
      name.textContent = label;
      row.append(name);
      row.insertCell().textContent = length;
      putTime(row.insertCell(), latest);
      latest += length;
    }
    if (horizon > total) segment("spare", horizon - total);
    const marker = byId("boundary");
    marker.hidden = launch < now;
    if (!marker.hidden) {
      const fraction = horizon ? (launch - now) / horizon : 1;
      marker.style.left = fraction * 100 + "%";
      marker.style.setProperty("--align", fraction > .75 ? "-100%" : fraction < .25 ? "0%" : "-50%");
      byId("launchMark").textContent = "Launch " + clock(launch);
    }
    byId("startLabel").textContent = "Now " + clock(now);
    byId("endLabel").textContent = duration(total) + " planned";
    byId("finishLabel").textContent = plan.retry ? "Finish if you start now and retry" : "Finish if you start now";
    putTime(byId("finish"), finish);
  }

  function update() {
    const plan = {};
    let error;
    for (const input of fields) {
      const time = input.type === "time";
      const valid = input.validity.valid && (time || /^\d+$/.test(input.value));
      if (!valid) {
        input.setAttribute("aria-invalid", "true");
        input.setAttribute("aria-errormessage", "detail");
        error ||= time ? "Enter both times in hours and minutes for the same UTC day."
          : "Use whole minutes from 0 to 1,440 for each estimate. Enter 0 to skip a step.";
      } else {
        input.removeAttribute("aria-invalid");
        input.removeAttribute("aria-errormessage");
        plan[input.id] = time ? input.valueAsNumber / 60000 : input.valueAsNumber;
      }
    }
    if (error) {
      byId("schedule").hidden = true;
      summary("late", "Incomplete schedule", "Check the inputs.", error);
      byId("mobileResult").textContent = error;
      return;
    }
    const first = plan.now + plan.wait + plan.resume + plan.edit + plan.test;
    const finish = first + plan.retry;
    const total = finish - plan.now;
    describe(plan, first, finish, total);
    if (plan.now <= plan.launch && total > 0) {
      byId("mobileResult").textContent += " Finish at " + clock(finish) + " UTC.";
    }
    byId("schedule").hidden = total === 0;
    timeline(plan, total, finish);
  }

  form.addEventListener("input", update);
  form.addEventListener("change", update);
  form.addEventListener("submit", event => event.preventDefault());
  byId("resetPlan").addEventListener("click", () => {
    form.reset();
    update();
  });
  byId("example").addEventListener("click", () => {
    byId("wait").value = "10";
    byId("resume").value = "5";
    update();
  });
  update();
  document.querySelector(".workspace").hidden = false;
})();
