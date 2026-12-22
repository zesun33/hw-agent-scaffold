IMAGES := {{IMAGES}}
VERILOG_IMAGE := {{VERILOG}}
CONTAINER_RUNTIME ?= podman

.PHONY: images sim

images:
	@set -e; for image in $(IMAGES); do $(CONTAINER_RUNTIME) pull "$$image"; done

sim:
	$(CONTAINER_RUNTIME) run --rm --network=none \
	  -v "$(CURDIR):/workspace:Z" -w /workspace $(VERILOG_IMAGE) \
	  bash -ec 'iverilog -g2012 -s counter_tb -o /tmp/sim.vvp rtl/counter.v tb/counter_tb.v; \
	    vvp /tmp/sim.vvp > /tmp/sim.log || { cat /tmp/sim.log; exit 1; }; \
	    cat /tmp/sim.log; grep -Fx PASS /tmp/sim.log >/dev/null'
