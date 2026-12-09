<?php namespace std\stat\plot\controllers;

class Main extends \Controller
{
    public function reload()
    {
        $this->jquery('|')->replace($this->view());
    }

    public function view()
    {
        $v = $this->v('|');

        $v->assign([
                       'CONTENT' => false,
                   ]);

        $this->css();

        $this->c('\d3js~:load');

        $this->widget(':|', [
            '.r'     => [
                'updatePlotHeight' => $this->_p('>xhr:updatePlotHeight'),
            ],
            'series' => $this->data('series'),
        ]);

        return $v;
    }

    private function getSeries()
    {
        if (!$series = $this->data('series')) {
            if ($seriesCall = $this->data('calls/get_series')) {
                $series = $this->_call($seriesCall)->perform();
            }
        }

        $series= $series ?: [];

        foreach ($series as $serie) {

        }
    }
}
